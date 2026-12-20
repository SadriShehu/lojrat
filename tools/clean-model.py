# Cleans a 3D model for the game with Blender.
#
# Blender --background --factory-startup --python tools/clean-model.py -- \
#   <source.glb> <output.glb or -> <folder for check pictures or -> <turn in degrees or auto> \
#   <most triangles> <texture size> [few] [plain=#rrggbb]
#
# The output is 1 unit tall, stands on the ground at the centre and looks to +Z.
# It has Draco compression and a WebP texture.

import math
import sys
import bpy
from mathutils import Vector

arguments = sys.argv[sys.argv.index('--') + 1:]
source, output, render_folder, turn_degrees, triangle_budget, texture_size = arguments[:6]
turn_degrees = 0 if turn_degrees == 'auto' else float(turn_degrees)
triangle_budget = int(triangle_budget)
texture_size = int(texture_size)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [item for item in bpy.context.scene.objects if item.type == 'MESH']
for item in bpy.context.scene.objects:
    item.select_set(item.type == 'MESH')
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1:
    bpy.ops.object.join()
figure = bpy.context.view_layer.objects.active
bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def heading_from_shape():
    points = [figure.matrix_world @ vertex.co for vertex in figure.data.vertices]
    count = len(points)
    mean_x = sum(p.x for p in points) / count
    mean_y = sum(p.y for p in points) / count
    xx = sum((p.x - mean_x) ** 2 for p in points) / count
    yy = sum((p.y - mean_y) ** 2 for p in points) / count
    xy = sum((p.x - mean_x) * (p.y - mean_y) for p in points) / count
    along = 0.5 * math.atan2(2 * xy, xx - yy)
    axis = Vector((math.cos(along), math.sin(along), 0))
    highest = sorted(points, key=lambda p: p.z)[-max(count // 20, 1):]
    head_side = sum((p.x - mean_x) * axis.x + (p.y - mean_y) * axis.y for p in highest)
    if head_side < 0:
        axis = -axis
    return math.atan2(axis.y, axis.x)


if arguments[3] == 'auto':
    facing = heading_from_shape()
    turn = -math.pi / 2 - facing
    print('HEADING found %.1f degrees, turning %.1f' % (math.degrees(facing), math.degrees(turn)))
else:
    turn = math.radians(turn_degrees)
figure.rotation_euler = (0, 0, turn)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)


def bounds():
    points = [figure.matrix_world @ Vector(corner) for corner in figure.bound_box]
    low = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    high = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    return low, high


low, high = bounds()
height = high.z - low.z
figure.location = (-(low.x + high.x) / 2, -(low.y + high.y) / 2, -low.z)
bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
figure.scale = (1 / height, 1 / height, 1 / height)
bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

figure.data.calc_loop_triangles()
triangles = len(figure.data.loop_triangles)
if triangles > triangle_budget:
    modifier = figure.modifiers.new('budget', 'DECIMATE')
    modifier.ratio = triangle_budget / triangles
    bpy.ops.object.modifier_apply(modifier='budget')
bpy.ops.object.shade_smooth()
for material in bpy.data.materials:
    surface = material.node_tree.nodes.get('Principled BSDF') if material.use_nodes else None
    if surface:
        surface.inputs['Roughness'].default_value = 0.8
        surface.inputs['Metallic'].default_value = 0
        plain = [value for value in arguments[6:] if value.startswith('plain=')]
        if plain:
            red, green, blue = (int(plain[0][7 + step:9 + step], 16) / 255 for step in (0, 2, 4))
            for link in list(surface.inputs['Base Color'].links):
                material.node_tree.links.remove(link)
            surface.inputs['Base Color'].default_value = (red ** 2.2, green ** 2.2, blue ** 2.2, 1)
for image in bpy.data.images:
    if image.size[0] > texture_size:
        image.scale(texture_size, texture_size)

figure.data.calc_loop_triangles()
low, high = bounds()
print('RESULT triangles', len(figure.data.loop_triangles), 'size x %.2f y %.2f z %.2f' % tuple(high - low))

if output != '-':
    bpy.ops.export_scene.gltf(
        filepath=output,
        export_format='GLB',
        export_image_format='WEBP',
        export_image_quality=88,
        export_apply=True,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        use_selection=False,
    )

if render_folder != '-':
    scene = bpy.context.scene
    for engine in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT', 'CYCLES'):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    if scene.render.engine == 'CYCLES':
        scene.cycles.samples = 24
    scene.render.resolution_x = 300
    scene.render.resolution_y = 300
    scene.render.film_transparent = False
    scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('sky')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.78, 0.92, 1)
    world.node_tree.nodes['Background'].inputs[1].default_value = 0.75
    scene.world = world
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 1.6
    sun.rotation_euler = (math.radians(50), 0, math.radians(30))
    scene.collection.objects.link(sun)
    camera = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    camera.data.lens = 60
    scene.collection.objects.link(camera)
    scene.camera = camera
    target = Vector((0, 0, 0.5))
    views = [(0, 18), (45, 18), (90, 18), (180, 18), (0, 80)] if 'few' in arguments[6:] else [(angle, 18) for angle in range(0, 360, 45)] + [(0, 80)]
    for number, (angle, lift) in enumerate(views):
        around = math.radians(angle)
        up = math.radians(lift)
        reach = 3.4
        camera.location = target + Vector((math.sin(around) * math.cos(up) * reach, -math.cos(around) * math.cos(up) * reach, math.sin(up) * reach))
        camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
        scene.render.filepath = '%s/view-%d.png' % (render_folder, number)
        bpy.ops.render.render(write_still=True)
    print('RENDERED with', scene.render.engine)
