// EP07 — local x forward, z athwartships. All dimensions in metres.
// Build the details once. The hull already mirrors its lower deck in Y.
(function (G) {
  'use strict';

  function install(T, ship, ctx = {}) {
    if (!ship?.upper?.layer || !ship.lower?.layer) return null;
    if (ship.cabin49) return ship.cabin49;
    const lite = !!ctx.renderer?.isSoftware38;
    const paint = 0x9ba9a4, steel = 0x839496, edge = 0xb4c4bf, rubber = 0x293438;
    const enamel = 0x475b60, gasket = 0x182328, brass = 0xab854e;
    const V = (...p) => new T.Vector3(...p);
    const up = V(0, 1, 0);
    const cube = new T.BoxGeometry();
    const round = new T.CylinderGeometry(1, 1, 1, lite ? 8 : 12);
    const colors = new Map();
    const stats = { rooms: 0, lamps: 0, rails: 0, batches: 0, triangles: 0, safety: 0, wipers: 0 };
    const meta = { cabin49: true, navExclude: true };
    // One indexed mesh per functional section. No network material or texture
    // dependencies. Both Three.js and the depth-tested CPU view use these RGBs.
    function batch(name, roughness = .58, metalness = .2) {
      const positions = [], normals = [], rgb = [], indices = [];
      const p = V(), n = V(), q = new T.Quaternion();
      function add(shape, x, y, z, w, h, d, hex, rotation) {
        if (!colors.has(hex)) colors.set(hex, new T.Color(hex));
        const c = colors.get(hex), { position, normal } = shape.attributes;
        const offset = positions.length / 3;
        for (let i = 0; i < position.count; i++) {
          p.set(position.getX(i) * w, position.getY(i) * h, position.getZ(i) * d);
          n.fromBufferAttribute(normal, i);
          if (rotation) { p.applyQuaternion(rotation); n.applyQuaternion(rotation); }
          positions.push(p.x + x, p.y + y, p.z + z);
          normals.push(n.x, n.y, n.z);
          rgb.push(c.r, c.g, c.b);
        }
        for (const i of shape.index.array) indices.push(offset + i);
      }
      return {
        box: (...args) => add(cube, ...args),
        rod(a, b, radius, hex) {
          const vec = V(...b).sub(V(...a)), length = vec.length();
          q.setFromUnitVectors(up, vec.normalize());
          add(round, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, radius, length, radius, hex, q);
        },
        finish() {
          const geo = new T.BufferGeometry();
          geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
          geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
          geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
          geo.setIndex(indices);
          geo.computeBoundingBox();
          geo.computeBoundingSphere();
          const mat = new T.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness, metalness });
          mat.name = 'cabin49.' + name;
          const obj = new T.Mesh(geo, mat);
          obj.name = mat.name;
          Object.assign(obj.userData, meta);
          obj.receiveShadow = true;
          stats.batches += 2;
          stats.triangles += 2 * indices.length / 3;
          return obj;
        }
      };
    }

    const cabin = batch('cabin_liners'), rail = batch('returned_grips', .38, .56);
    const lid = batch('deckhead'), helm = batch('helm', .48, .4);
    // Seal the 20 mm gap between the wall caps and the cambered roof.
    lid.box(-2.625, 2.49, 0, 18.85, .02, 6.39, 0x929e98);
    function hanger(x,z) {
      const nearBeam = Math.abs((x + 11.75) - 1.15 * Math.round((x + 11.75) / 1.15));
      lid.rod([x,2.363,z], [x,2.3675,z], .071, steel);
      if (nearBeam > .098) {
        lid.rod([x,2.4145,z], [x,2.462,z], .050, enamel);
        lid.box(x,2.471,z,.180,.018,.156,steel);
      }
      stats.lamps += 2;
    }
    for (const [x,z] of [[-10.95,-.28],[-7.85,.28],[-4.75,-.28],[-1.65,.28],[1.05,-.28],[4.55,.28],[-1.35,2.35],[1.50,2.35]]) hanger(x,z);
    for (const s of [-1,1]) {
      // The paired transverse walls stop on the corridor wall centreline.
      // Complete their exposed ends without projecting into the doorway.
      for (const [x,w] of [[-9.425,.13],[-6.775,.13],[-4.1425,.095]]) {
        cabin.box(x,1.24,s*.9325,w,2.48,.065,enamel);
      }
      for (const x of [-10.75,-8.10,-5.45]) {
        stats.rooms += 2;
        hanger(x,s*2.06);
        // Short grab bars return to the solid panel below each privacy pane.
        // Neither the 960 mm door aperture nor its hinge sweep is bridged.
        const a=x-1.106, b=x+.09, z=s*.827;
        rail.rod([a,.832,z],[b,.832,z],.019,edge);
        for (const at of [a,b]) {
          rail.rod([at,.832,z],[at,.832,s*.89],.017,steel);
          rail.rod([at,.832,s*.89],[at,.832,s*.90],.037,enamel);
        }
        stats.rails+=2;
        // Returned cove skirting, window drip channel and the two corner
        // closures. Preserve the moving cabinet and the side-mounted phone.
        cabin.box(x-.53,.055,s*.894,1.46,.11,.012,rubber);
        cabin.box(x-.53,.116,s*.894,1.46,.012,.012,steel);
        cabin.box(x,.05,s*3.108,2.39,.10,.012,rubber);
        cabin.box(x,.936,s*3.086,2.25,.022,.056,steel);
        cabin.box(x,.956,s*3.062,2.25,.018,.008,edge);
        for (const k of [-1,1]) {
          cabin.box(x+k*1.186,1.24,s*3.092,.018,2.48,.044,enamel);
          cabin.box(x+k*1.187,.052,s*2.40,.016,.104,1.35,rubber);
          cabin.box(x+k*1.187,2.344,s*2.055,.016,.032,1.97,steel);
        }
        // Return-air grille on the inboard wall above the door. The lip and
        // recessed louvres stay above the 2.00 m opening on both faces.
        const cx=x+.71;
        cabin.box(cx,2.211,s*.892,.656,.154,.016,steel);
        cabin.box(cx,2.211,s*.881,.610,.116,.006,gasket);
        for(const yy of [2.169,2.197,2.225,2.253])
          cabin.box(cx,yy,s*.871,.604,.009,.014,paint);
        // Welded plinth closes the gap under the existing steel locker.
        cabin.box(x-1.02,.01,s*1.43,.316,.02,.375,enamel);
      }
    }
    // The front console has a real gearbox support, shaft collar and boss.
    // The bridge floor is flush to the deck on the central walking line.
    helm.box(10.11,.94,-.96,.26,.28,.282,enamel);
    helm.rod([9.978,1.12,-.96],[10.24,1.12,-.96],.107,steel);
    helm.rod([9.947,1.12,-.96],[9.978,1.12,-.96],.078,rubber);
    helm.rod([9.783,1.12,-.96],[9.868,1.12,-.96],.067,steel);
    helm.rod([9.777,1.12,-.96],[9.783,1.12,-.96],.041,brass);
    // The compass and gauge plate have separate load paths to the worktop.
    helm.box(10.163,1.490,.30,.082,.020,.170,enamel);
    helm.rod([10.163,1.50,.30],[10.163,1.6025,.30],.048,steel);
    for(const s of [-1,1]) {
      const z=1.78*s;
      helm.box(9.46,.402,z,.243,.796,.548,enamel);
      helm.box(9.46,.017,z,.33,.028,.654,rubber);
      for (const dz of [-.18,.18]) {
        helm.rod([9.43,.949,z+dz-.049],[9.43,.949,z+dz+.049],.043,steel);
        helm.rod([9.43,1.19,z+dz-.050],[9.43,1.19,z+dz+.050],.033,rubber);
      }
      const seat=s*1.02;
      helm.rod([8.88,.004,seat],[8.88,.075,seat],.181,enamel);
      helm.rod([8.88,.53,seat],[8.88,.55,seat],.205,steel);
      for (const k of [-1,1]) {
        const zf = seat+.267*k;
        helm.rod([9.39,.004,zf],[9.39,.15,zf],.016,steel);
        helm.rod([9.39,.004,zf],[9.39,.021,zf],.043,rubber);
      }
      // Follow the flat pane between the centre post and z = +/-1.38.
      const px=11.48-.16*1.02/1.38;
      helm.rod([px+.061,.962,seat],[px+.108,.962,seat],.052,enamel);
      helm.rod([px+.108,.962,seat],[px+.108,1.124,seat],.017,rubber);
      helm.rod([px+.108,1.12,seat],[px+.024,1.12,seat],.016,rubber);
    }
    // Retain the original wheelhouse control group; its pointers were facing
    // through the glass. Small enamel tick marks follow each dial's radius.
    for (let i=0;i<4;i++) {
      const z=.32-.54+i*.36;
      helm.rod([10.075,1.24,z],[10.095,1.24,z],.012,brass);
      for (let k=-3;k<=3;k++){
        const angle=k*Math.PI/4;
        helm.rod([10.091,1.24+.055*Math.cos(angle),z+.055*Math.sin(angle)],
                 [10.091,1.24+.074*Math.cos(angle),z+.074*Math.sin(angle)],.0035,rubber);
      }
    }
    const cabinMesh=cabin.finish(), railMesh=rail.finish(), lidMesh=lid.finish(), helmMesh=helm.finish();
    cube.dispose(); round.dispose();
    const moved = new Map(), fixed = [];
    // New or relocated physical obstructions use the same ship-relative
    // coordinates as the original provider. Keep dynamic leaves live.
    function bounds(o,face,id) {
      return {face,id,dynamic:false,active:true,xMin:o.min.x,xMax:o.max.x,yMin:o.min.y,yMax:o.max.y,zMin:o.min.z,zMax:o.max.z};
    }
    ship.group.updateWorldMatrix(true,false);
    const rootInv = ship.group.matrixWorld.clone().invert();
    function localBounds(o) {
      o.updateWorldMatrix(true,true);
      const b = new T.Box3();
      o.traverse(m=>{
        if (!m.geometry) return;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const matrix = new T.Matrix4().multiplyMatrices(rootInv,m.matrixWorld);
        b.union(m.geometry.boundingBox.clone().applyMatrix4(matrix));
      });
      return b;
    }
    for (const [id,face,deck] of [['upper','A',ship.upper],['lower','B',ship.lower]]) {
      const group = new T.Group();
      group.name=id+'.cabin49';
      Object.assign(group.userData,meta);
      deck.rooms.add(group);
      group.add(cabinMesh.clone());
      deck.roof.add(lidMesh.clone());
      const fittings=deck.layer.getObjectByName(id+'.quality_fittings');
      const prior=fittings?.getObjectByName('cabin.continuous_corridor_handrail');
      if(prior) {
        prior.traverse(o=>o.geometry?.dispose());
        prior.clear();
        prior.userData.segmentedAtDoors=true;
      }
      (prior||group).add(railMesh.clone());
      for (const s of [-1,1]) {
        const suffix=s<0?'forward':'midship';
        const station=fittings?.getObjectByName('cabin.safety_station.'+suffix);
        if (station) {
          // Both sides of the pilot access, fixed to the blank bulkhead.
          // The original mounting placed this cabinet inside a window wall.
          station.rotation.y=Math.PI/2;
          station.position.set(6.66,.43,s*1.74);
          const pin=station.getObjectByName('safety.extinguisher_pin');
          const handle=station.getObjectByName('safety.extinguisher_handle');
          if (pin) pin.position.y=.567;
          if (handle) handle.position.y-=.133;
          fixed.push(bounds(localBounds(station),face,id+'.safety.'+suffix));
          stats.safety++;
        }
        const panel=fittings?.getObjectByName('cabin.ceiling_service_panel.'+(s<0?'forward':'aft'));
        if (panel) {
          deck.roof.add(panel);
          panel.position.set(s<0?-10.02:-6.58,2.467,.18);
        }
      }
      for (const s of [-1,1]) {
        const v = new T.Box3(V(0,0,0),V(0,0,0));
        for (const x of [-10.75,-8.10,-5.45]) {
          v.min.set(x-1.125,.795,Math.min(s*.808,s*.9));
          v.max.set(x+.109,.869,Math.max(s*.808,s*.9));
          deck.layer.updateWorldMatrix(true,false);
          v.applyMatrix4(new T.Matrix4().multiplyMatrices(rootInv,deck.layer.matrixWorld));
          fixed.push(bounds(v,face,id+'.grip.'+s+'.'+x));
        }
      }
      const pil=deck.layer.getObjectByName(id+'.wheelhouse');
      if(!pil?.getObjectByName('wheelhouse.steering_shaft')) continue;
      pil.add(helmMesh.clone());
      const cluster=pil.getObjectByName('wheelhouse.actual_instrument_cluster');
      if(cluster) {
        cluster.position.set(10.163,1.14,.32);
        const compass=cluster.getObjectByName('helm.fluid_compass');
        if(compass) compass.position.x=0;
        cluster.traverse(o=>{
          if (o.name==='helm.analogue_gauge_face') o.rotation.y=-Math.PI/2;
        });
      }
      for (const o of pil.children) {
        const s=Math.sign(o.position.z);
        const paneX=11.48-.16*Math.abs(o.position.z)/1.38;
        switch(o.name) {
          case 'wheelhouse.non_skid_driver_floor':
            o.position.y=-.0185; break;
          case 'wheelhouse.foot_rail':
            o.position.x=9.39; break;
          case 'wheelhouse.windshield_wiper_arm':
            o.position.x=paneX+.024; stats.wipers++; break;
          case 'wheelhouse.windshield_wiper_blade':
            o.position.x=paneX+.020;
            o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(up,-s*Math.atan(.16/1.38)));
            break;
          default: continue;
        }
        const key=pil.name+'::'+o.id;
        moved.set(key,bounds(localBounds(o),face,key));
      }
    }
    const original=ship.getWalkObstacles;
    if(original) ship.getWalkObstacles=function() {
      const obstacles=original.call(ship);
      for(let i=0;i<obstacles.length;i++) {
        const updated=moved.get(obstacles[i].id);
        if(updated) obstacles[i]=updated;
      }
      return obstacles.concat(fixed);
    };
    ship.cabin49=Object.freeze(stats);
    return ship.cabin49;
  }
  // Hull-local metres, shared by the walking camera and the audio listener.
  // Y=0 is open sea. Lower rooms are measured in their own gravity frame.
  function roomAt({x,y,z}) {
    const h=y<0?-2.45-y:y-1.25, pilot=x>6.8;
    const span=pilot?2.62-Math.max(0,x-10.62)*.95:3.195;
    const side=x>=-4.03&&x<=2.82&&z>0?4.5:span;
    const ceiling=pilot?3.04:2.48;
    const dist=Math.min(h,ceiling-h,side-Math.abs(z),x+12.05,11.48-x);
    const v=Math.max(0,Math.min(1,(dist+.12)/.56)),closed=v*v*(3-2*v);
    const cabin=x< -4.03&&Math.abs(z)>.965;
    const label=!closed?'outside':pilot?'helm':cabin?'cabin':Math.abs(z)<.965?'corridor':'handoff';
    const width=cabin?2.10:label==='corridor'?1.80:pilot?5.24:3.54;
    return {label,closed,width,ceiling,h};
  }
  G.EP07Cabin49 = {install,roomAt};
})(globalThis);
