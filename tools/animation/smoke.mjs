// Isolated toolchain checks. These imports are not shipped with the classic renderer.
import * as T from 'three'
import {MeshBVH} from 'three-mesh-bvh'
import R from '@dimforge/rapier3d-compat'
import {init,NavMeshQuery} from 'recast-navigation'
import {generateSoloNavMesh} from 'recast-navigation/generators'
import {BloomEffect} from 'postprocessing'
import {BatchedRenderer} from 'three.quarks'
import {GUI} from 'lil-gui'
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'
const tests={}
assert.equal(T.REVISION,'170')
tests.three=T.REVISION
await R.init()
const world=new R.World({x:0,y:-9.81,z:0})
world.createCollider(R.ColliderDesc.cuboid(5,.1,5))
const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(0,3,0))
world.createCollider(R.ColliderDesc.ball(.4),body)
for(let n=0;n<180;n++)world.step()
tests.settledY=body.translation().y
assert(Math.abs(tests.settledY-.5)<.01)
world.free()
const geo=new T.PlaneGeometry(16,16,4,4).rotateX(-Math.PI/2)
const bvh=new MeshBVH(geo)
const hit=bvh.raycastFirst(new T.Ray(new T.Vector3(0,2,0),new T.Vector3(0,-1,0)),T.DoubleSide)
assert(Math.abs(hit.distance-2)<1e-5);tests.bvhDistance=hit.distance
await init()
const {success,navMesh}=generateSoloNavMesh(geo.attributes.position.array,geo.index.array,{cs:.2,ch:.1})
assert(success)
const query=new NavMeshQuery(navMesh)
const route=query.computePath({x:-2,y:.2,z:-2},{x:2,y:.2,z:2})
assert(route.success&&route.path.length>=2)
tests.navmeshPath=route.path;query.destroy();navMesh.destroy()
const actor=new T.Group(),mixer=new T.AnimationMixer(actor)
const clip=new T.AnimationClip('Verify',1,[new T.NumberKeyframeTrack('.position[y]',[0,1],[0,1])])
mixer.clipAction(clip).play();mixer.update(.25);assert.equal(actor.position.y,.25)
tests.mixer=true
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
assert(MeshoptEncoder.supported&&MeshoptDecoder.supported)
tests.meshopt=true
const bloom=new BloomEffect();bloom.dispose()
assert(new BatchedRenderer().isObject3D);assert.equal(typeof GUI,'function')
tests.postprocessing='Bloom constructed'
tests.quarks='Batch constructed'
tests.lilGUI='import only'
tests.webGPU='No renderer switch in Phase 0'
console.log(tests)
writeFileSync('../../evidence/pipeline.json',JSON.stringify(tests,null,2))
