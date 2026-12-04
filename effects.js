import * as THREE from './vendor/three.module.js';
export function createEffects(scene) {
  const active=[];
  function cloudTexture(fire){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(64,64,2,64,64,62);
    g.addColorStop(0,fire?'#fffceeff':'#ffffffcc');g.addColorStop(.35,fire?'#ffc34ddd':'#ffffff99');g.addColorStop(.7,fire?'#ed681b66':'#ffffff44');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    const pixels=ctx.getImageData(0,0,128,128);for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]*=.72+.28*((Math.sin(i*12.98)*43758.54)%1+1)/2;ctx.putImageData(pixels,0,0);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;return texture;
  }
  const fireTexture=cloudTexture(true),smokeTexture=cloudTexture(false);
  // Reuse a light: adding/removing lights mid-explosion would recompile city shaders.
  const flash=new THREE.PointLight('#ffad58',0,24,2);scene.add(flash);
  return {
    tracer(from,to,color='#ffdb8d') {
      const object=new THREE.Line(new THREE.BufferGeometry().setFromPoints([from,to]),new THREE.LineBasicMaterial({color}));scene.add(object);active.push({object,age:0,duration:.09});
    },
    explode(position) {
      const object=new THREE.Group();object.name='explosion';object.position.copy(position);scene.add(object);
      for(let i=0;i<18;i++) {
        const particle=new THREE.Sprite(new THREE.SpriteMaterial({map:fireTexture,color:i%3?'#ffffff':'#fff3cf',blending:THREE.AdditiveBlending,transparent:true,opacity:.95,depthWrite:false,toneMapped:false}));
        particle.userData.direction=new THREE.Vector3(Math.sin(i*2.4),.25+(i%4)*.3,Math.cos(i*2.4));particle.userData.kind='fire';object.add(particle);
      }
      for(let i=0;i<8;i++) {
        const smoke=new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTexture,color:i%2?'#353b40':'#5e5c57',transparent:true,opacity:0,depthWrite:false}));
        smoke.userData.kind='smoke';smoke.userData.direction=new THREE.Vector3(Math.sin(i*2.4)*.8,1+i*.12,Math.cos(i*2.4)*.8);object.add(smoke);
      }
      const ring=new THREE.Mesh(new THREE.RingGeometry(.9,1,48),new THREE.MeshBasicMaterial({color:'#ffd59b',transparent:true,opacity:.8,depthWrite:false,side:THREE.DoubleSide}));
      ring.rotation.x=-Math.PI/2;ring.position.y=.12;ring.userData.kind='ring';object.add(ring);
      active.push({object,age:0,duration:4.5,explosion:true});
    },
    update(dt) {
      flash.intensity=0;
      for(let i=active.length-1;i>=0;i--) {
        const effect=active[i];effect.age+=dt;
        if(effect.explosion) {
          const light=220*Math.max(0,1-effect.age/.35);
          if(light>flash.intensity){flash.intensity=light;flash.position.copy(effect.object.position);flash.position.y+=1;}
          effect.object.children.forEach((p,index)=>{
            if(p.userData.kind==='ring'){p.scale.setScalar(Math.max(.1,effect.age*24));p.material.opacity=Math.max(0,.8-effect.age*1.6);return;}
            if(p.userData.kind==='smoke') {
              p.position.copy(p.userData.direction).multiplyScalar(effect.age*1.4);p.position.y+=1;
              p.scale.setScalar(1.4+effect.age*1.8);p.material.opacity=Math.max(0,Math.min(.6,effect.age*2)*(1-effect.age/4.5));return;
            }
            p.position.copy(p.userData.direction).multiplyScalar(effect.age*(3+index%3));p.position.y+=effect.age;
            p.scale.setScalar(.45+Math.min(effect.age,1.1)*1.8);p.material.opacity=Math.max(0,.95-effect.age*.85);
          });
        }
        if(effect.age>effect.duration){scene.remove(effect.object);effect.object.traverse(child=>{if(!child.isSprite)child.geometry?.dispose();child.material?.dispose();});active.splice(i,1);}
      }
    },
  };
}
