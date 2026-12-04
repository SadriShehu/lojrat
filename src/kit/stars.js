import * as THREE from 'three'
import { createShapeGeometry } from './shapes.js'
import { easeOutCubic } from './motions.js'

const STAR_COLORS = [0xffd93b, 0xffffff, 0xff8fc7, 0x7fe0ff]

export function burstStars(stage, position, starCount = 14) {
  const burst = new THREE.Group()
  const geometry = createShapeGeometry('star', 0.08)
  burst.position.copy(position)
  burst.quaternion.copy(stage.camera.quaternion)
  stage.root.add(burst)

  const flights = Array.from({ length: starCount }, (_, index) => {
    const star = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: STAR_COLORS[index % STAR_COLORS.length] }),
    )
    const angle = (index / starCount) * Math.PI * 2 + Math.random() * 0.5
    const distance = 1.3 + Math.random() * 1.6
    burst.add(star)
    return {
      star,
      offset: new THREE.Vector3(Math.cos(angle) * distance, Math.sin(angle) * distance, 0.5),
      size: 0.35 + Math.random() * 0.35,
      spin: (Math.random() - 0.5) * 8,
    }
  })

  stage
    .tween({
      duration: 0.95,
      update: (progress) => {
        const travelled = easeOutCubic(progress)
        for (const { star, offset, size, spin } of flights) {
          star.position.copy(offset).multiplyScalar(travelled)
          star.position.y -= progress * progress * 0.9
          star.rotation.z = spin * progress
          star.scale.setScalar(Math.max(Math.sin(progress * Math.PI) * size, 0.001))
        }
      },
    })
    .then(() => stage.discard(burst))
}
