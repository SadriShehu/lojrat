import * as THREE from 'three'
import { createShapeGeometry } from './shapes.js'
import { easeOutCubic } from './motions.js'

const STAR_COLORS = [0xffd93b, 0xffffff, 0xff8fc7, 0x7fe0ff]
const HEART_COLORS = [0xff5c8a, 0xff8fb8, 0xe53935]

export function burstStars(stage, position, starCount = 14, burstSize = 1) {
  const burst = new THREE.Group()
  const geometry = createShapeGeometry('star', 0.08)
  burst.position.copy(position)
  burst.scale.setScalar(burstSize)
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

export function floatHearts(stage, position, heartCount = 7) {
  const hearts = new THREE.Group()
  const geometry = createShapeGeometry('heart', 0.08)
  hearts.position.copy(position)
  hearts.quaternion.copy(stage.camera.quaternion)
  stage.root.add(hearts)

  const flights = Array.from({ length: heartCount }, (_, index) => {
    const heart = new THREE.Mesh(
      geometry,
      new THREE.MeshBasicMaterial({ color: HEART_COLORS[index % HEART_COLORS.length], depthTest: false, fog: false }),
    )
    heart.renderOrder = 6
    hearts.add(heart)
    return {
      heart,
      across: (index / (heartCount - 1) - 0.5) * 2.2,
      rise: 1.6 + Math.random() * 1.2,
      sway: Math.random() * Math.PI * 2,
      size: 0.3 + Math.random() * 0.25,
      delay: Math.random() * 0.25,
    }
  })

  stage
    .tween({
      duration: 1.6,
      update: (progress) => {
        for (const { heart, across, rise, sway, size, delay } of flights) {
          const flown = Math.max((progress - delay) / (1 - delay), 0)
          heart.position.set(across + Math.sin(flown * 6 + sway) * 0.18, easeOutCubic(flown) * rise, 0.4)
          heart.scale.setScalar(Math.max(Math.sin(flown * Math.PI) * size, 0.001))
        }
      },
    })
    .then(() => stage.discard(hearts))
}
