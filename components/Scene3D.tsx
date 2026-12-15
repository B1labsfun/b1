"use client";
import {Canvas,useFrame} from "@react-three/fiber";import {Float} from "@react-three/drei";import {useRef} from "react";
function Knot(){const r=useRef<any>(null);useFrame((s,d)=>{if(r.current){r.current.rotation.x+=d*.25;r.current.rotation.y+=d*.4;r.current.position.x=s.pointer.x*.25;r.current.position.y=s.pointer.y*.25}});
return <Float speed={2} floatIntensity={.7}><mesh ref={r}><torusKnotGeometry args={[1.05,.34,220,36]}/><meshStandardMaterial color="#2f5bff" metalness={.9} roughness={.18}/></mesh></Float>}
export default function Scene3D(){return <Canvas camera={{position:[0,0,4.4],fov:45}} dpr={[1,1.6]} gl={{alpha:true,antialias:true}} style={{width:"100%",height:"100%"}}><ambientLight intensity={.7}/><pointLight position={[4,4,4]} intensity={60} color="#8fb0ff"/><pointLight position={[-4,-2,3]} intensity={25} color="#ffffff"/><Knot/></Canvas>}
