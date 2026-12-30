/* EP01 · stationary director poses for the V37 short-haired rig.
 * All timing comes from the scene clock. The live controller, locomotion,
 * animation mixer and measured contact solvers own their original poses. */
(function (root) {
  'use strict';
  const installed = new WeakSet();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ease = (t, start, end) => {
    const s = clamp((t - start) / (end - start), 0, 1);
    return s * s * (3 - 2 * s);
  };
  const envelope = (t, a, b, c, d) => ease(t, a, b) * (1 - ease(t, c, d));

  // V37 is an asymmetric posed scan. Work in the original (pre-scale) mm.
  // The central muzzle line and the outer ruff have different lateral drift.
  // Grade between them over the whole zygomatic arch, with a shared midline
  // at the nose, mouth seam and eyes. Never stretch a rendered projection.
  function skull(x, y, z) {
    if (y <= 300 || z <= 230) return [x,y,z];
    const w = ease(y,300,404)*ease(z,230,360);
    const mid = -7;
    const inner = 1 - 8.6*ease(y,425,456) - 11.7*ease(y,456,506);
    const outer = 19 - 33*ease(y,417,507);
    const radius = Math.abs(x-inner);
    const jaw = ease(radius,33,97);
    const rim = 1 - (1-jaw)*ease(z,369,460);
    const axis = inner+(outer-inner)*rim;
    // Match the visible width of the narrower eye to its partner. Both
    // the eyelid and the corneal cap travel with their original UV islands.
    const socket = envelope(y,474,499,519,547)*ease(z,433,464);
    const orbit = (x-10.6)*.28*(1-ease(Math.abs(x-10.6),12,30))*socket;
    const width = 1 + .052*ease(y,434,480) - .046*ease(y,495,550)
      - rim*(.31*(1-ease(y,388,493)) + .043*ease(y,508,571)
             + .054*envelope(y,443,477,493,532));
    const cheek = envelope(y,399,452,466,522)*envelope(radius,24,56,81,111);
    const upper = ease(y,502,577)*(1-ease(y,577,625));
    const muzzle = ease(z,429,507)*(1-ease(y,467,500));
    const chin = (1-ease(y,430,460))*ease(z,448,526);
    const rawU = mid + (x-axis)*width + orbit;
    // The V37 scan's outer right cheek is visibly compressed against the
    // broader left cheek. Balance only the outer zygomatic rim. Eye, nose and
    // mouth landmarks stay on the calibrated map while the silhouette closes
    // symmetrically around the facial midline.
    const cheekBalance = envelope(y,400,440,505,545)*ease(radius,48,91)*ease(z,390,470);
    const balance = 1 + cheekBalance*(x<mid ? -.08 : .09);
    const u = mid + (rawU-mid)*balance;
    // Tuck the pointed lower jaw behind the nose and fill the lateral
    // whisker pads. Round the high forehead without lifting the ear tips.
    const v = y + (495-y)*.14*envelope(y,371,430,490,555)
      + 1.75*muzzle - 4*chin + 7*upper*(1-ease(radius,20,81)) - 1.8*socket;
    const rawDepth = z + 4.5*envelope(y,423,442,448,475)*envelope(radius,3,17,25,40)*ease(z,475,516) - 1.8*muzzle - 21*chin + 10.5*cheek*ease(z,368,462)
      + 6.6*upper*ease(z,392,459) + 8*ease(z,395,450)*envelope(y,342,388,405,438)
      + 8.5*Math.tanh((x-inner)*.04)*envelope(radius,31,62,76,100)*envelope(y,425,472,515,555)*ease(z,377,448);
    // The outer scan also carries a shallow left/right depth bias. Pull that
    // bias toward the same cheek plane so one side cannot look sunken in a
    // frontal shot while the eye and muzzle landmarks remain untouched.
    const depth = rawDepth + 2.6*Math.tanh((x-inner)*.04)*cheekBalance;
    return [x+w*(u-x),y+w*(v-y),z+w*(depth-z)];
  }

  // Eye aim must use the same face-space map as the visible skin. Keep this
  // pure helper exported so a regression cannot silently reintroduce the old
  // raw-coordinate gaze offset.
  function gazeMidpoint(faceMode='sculpt') {
    if(faceMode==='natural') return [-.0193,.509375,.47315];
    const left=skull(-49.2,509.5,473), right=skull(10.6,509.25,473);
    return [(left[0]+right[0])*.0005,(left[1]+right[1])*.0005,
      (left[2]+right[2])*.0005];
  }

  function cheeks(T,geometry) {
    const {position:p,normal:n}=geometry.attributes;
    const original=new T.BufferAttribute(new Float32Array(p.count*3),3);
    geometry.setAttribute('furSource',original);
    const matrix=new T.Matrix3(), normal=new T.Vector3(), eps=.03;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      original.setXYZ(i,x,y,z);
      if(y<=.30 || z<=.23)continue;
      const a=x*1000,b=y*1000,c=z*1000;
      const q=skull(a,b,c),dx=skull(a+eps,b,c),dy=skull(a,b+eps,c),dz=skull(a,b,c+eps);
      p.setXYZ(i,q[0]*.001,q[1]*.001,q[2]*.001);
      // Preserve split normals: differentiate the same continuous map
      // for every vertex, including both sides of each texture seam.
      matrix.set(dx[0]-q[0],dy[0]-q[0],dz[0]-q[0],
                 dx[1]-q[1],dy[1]-q[1],dz[1]-q[1],
                 dx[2]-q[2],dy[2]-q[2],dz[2]-q[2]);
      normal.fromBufferAttribute(n,i).applyMatrix3(matrix.invert().transpose()).normalize();
      n.setXYZ(i,normal.x,normal.y,normal.z);
    }
    p.needsUpdate=n.needsUpdate=true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
  }

  // Preserve the imported V37 head coordinates for the explicit natural-face
  // diagnostic mode. The production face uses the balanced R22 remap below.
  function naturalRest(T,geometry) {
    const p=geometry.attributes.position;
    const source=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++) source.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);
    geometry.setAttribute('furSource',new T.BufferAttribute(source,3));
  }

  function apply(T, rig, skin) {
    if (installed.has(rig)) return;
    const {bones: b, group} = rig;
    const query=new URLSearchParams(root.location?.search||'');
    // The imported V37 scan has a strong bind-space cheek asymmetry. The
    // balanced R22 remap is the default visible face. Keep the untouched
    // source as an explicit diagnostic mode instead of exposing the skewed
    // scan as the production silhouette.
    const faceMode=query.get('catFace')||'sculpt';
    const poseMode=query.get('catPose')||'natural';
    if(faceMode==='natural') naturalRest(T, skin.geometry);
    else cheeks(T, skin.geometry);
    const V = (...p) => new T.Vector3(...p), Q = () => new T.Quaternion();
    const headIndex = skin.skeleton.bones.indexOf(b.head);
    const bind = skin.skeleton.boneInverses[headIndex].clone().multiply(skin.bindMatrix);
    // Center gaze on the visible corneal midpoint after the same face map
    // used by the skin. The raw V37 midpoint is -19.3mm, but the production
    // sculpt maps both caps around -7mm. Using raw coordinates here pulls the
    // head and eyes left even when the rendered face is centered.
    const eyeMidpoint = V(...gazeMidpoint(faceMode)).applyMatrix4(bind);
    const forward = V(0, 0, 1).transformDirection(bind);
    const point = bone => bone.getWorldPosition(V());
    const orient = bone => bone.getWorldQuaternion(Q());
    const place = (bone, world) => bone.position.copy(bone.parent.worldToLocal(world));
    const rotate = (bone, rotation) =>
      bone.quaternion.copy(orient(bone.parent).invert().multiply(rotation)).normalize();
    const turn = (bone, axis, radians) =>
      rotate(bone, Q().setFromAxisAngle(axis, radians).multiply(orient(bone)));
    const pose = [b.neck2, b.head, b.earL_01, b.earR_01, b.spine2, b.spine_03, b.spine_08,
      b.clavicleL, b.frontUprL, b.frontLwrL, b.clavicleR, b.frontUprR, b.frontLwrR]
      .map(bone => ({bone, p: V(), r: Q()}));
    let posed = false;
    function restore() {
      if (!posed) return;
      for (const {bone, p, r} of pose) {
        bone.position.copy(p);
        bone.quaternion.copy(r);
      }
      group.updateMatrixWorld(true);
      posed = false;
    }

    // Even the lower forearm influences the bottom of this mesh. Pivot each
    // upper limb about its solved elbow. The scapula slides on the ribs, while
    // elbow, wrist, digital pads and every long-bone length remain invariant.
    function loadForequarters(side, up, lean, shift, breath, lift, crouch = 0) {
      const arms = ['L', 'R'].map(tag => {
        const blade = b['clavicle' + tag], arm = b['frontUpr' + tag], elbow = b['frontLwr' + tag];
        const hinge = point(elbow);
        const swing = tag === 'L' ? .19 * lean * (1 - .36 * lift) : .24 * lean + .082 * shift;
        const bend = Q().setFromAxisAngle(side, swing);
        const pivot = p => p.sub(hinge).applyQuaternion(bend).add(hinge);
        return {blade, arm, elbow, base: pivot(point(blade)), bladeQ: bend.clone().multiply(orient(blade)),
          armQ: bend.multiply(orient(arm)), elbowQ: orient(elbow)};
      });
      turn(b.spine2, side, .098 * lean - .012 * breath);
      if (crouch) turn(b.spine_03, side, crouch);
      turn(b.spine2, up, -.016 * lean - .076 * shift);
      place(b.spine_08, point(b.spine_08).addScaledVector(up, -.0024 * breath));
      for (const a of arms) {
        place(a.blade, a.base);
        rotate(a.blade, a.bladeQ);
        rotate(a.arm, a.armQ);
        rotate(a.elbow, a.elbowQ);
      }
    }

    function animate(q) {
      const {t, cat} = q;
      if (!cat || q.live || cat.moving || cat.pressRise || !Number.isFinite(t)) return;
      const cold = cat.lookDown > 0, paper = !!cat.paperPress, third = cat.thirdPressY != null;
      const reaction = clamp(cat.thirdReaction || 0, 0, 1);
      if (!cold && !third && !paper && q.paw) return;
      for (const {bone, p, r} of pose) {
        p.copy(bone.position);
        r.copy(bone.quaternion);
      }
      posed = true;
      const basis = orient(group);
      const up = V(0, 1, 0).applyQuaternion(basis), side = V(0, 0, 1).applyQuaternion(basis);
      const front = V(-1, 0, 0).applyQuaternion(basis);
      const actor = id => {
        const a = q.players?.[id];
        return a?.p && V(a.p[0], (a.y || 0) + .022, a.p[1]);
      };
      const cycle = 2.14 * t + .21 * Math.sin(.87 * t);
      const breath = .78 * Math.sin(cycle) + .22 * Math.sin(2 * cycle - .7);
      let target, attention, pitchLimit, roll, left, right, bend = 0;
      if (cold) {
        const s = t + 21;
        // The ear hears the motor first. Brace over the right forefoot
        // before the existing left paw starts its reach at 8.15 seconds.
        const brace = ease(s, 7.42, 8.36);
        const dip = envelope(s, 1.54, 3.12, 4.44, 5.78);
        const listen = envelope(s, 7.18, 7.42, 8.19, 8.88);
        const crouch = .100 + .025 * dip - .026 * brace;
        loadForequarters(side, up, .78 + .32 * dip + .23 * brace, brace, breath, q.paw || 0, crouch);
        // Fold from the thorax, then counter-rotate the skull. A cat
        // approaching a moving target keeps both eyes above its muzzle.
        turn(b.neck2, side, -crouch);
        turn(b.head, side, -.13);
        target = actor('aye');
        if (target) target.lerp(actor('chen') || target, .73 * dip)
          .lerp(actor('cheng') || target, .54 * envelope(s, 5.08, 5.74, 6.9, 7.59));
        attention = .63;
        pitchLimit = 1.035;
        roll = .049 + .047 * dip - .102 * listen;
        left = .37 * listen + .16 * envelope(s, 1.31, 1.44, 1.5, 1.79);
        right = -.17 * envelope(s, 5.01, 5.16, 5.52, 5.93) - .11 * brace;
      } else if (paper) {
        // 01-08. The ring of metal precedes the gaze sweeping the prone group.
        const ring = envelope(t, 480, 480.13, 480.48, 481.06);
        attention = envelope(t, 480.13, 480.78, 484.3, 486.4);
        const chip = q.props?.chips?.[0];
        target = chip ? V(chip[0], .012, chip[1]) : actor('aye');
        if (target) target.lerp(actor('cheng') || target, ease(t, 480.94, 482.38));
        pitchLimit = .87;
        left = .49 * ring;
        right = -.26 * envelope(t, 480.08, 480.22, 480.68, 481.47);
        roll = .084 * attention;
      } else if (third) {
        // 01-16/17. Follow Aye's shoe, then turn towards the glint on
        // the chair foot. Only the head chain may move over a pinned paw.
        const settle = ease(t, 536, 537.8) * (1 - Math.max(
          envelope(t, 1388, 1390, 1410, 1412), envelope(t, 1606, 1608, 1615, 1617)));
        if (settle) {
          const rest = .095 + .025 * Math.sin(t * .27) - .009 * breath;
          place(b.neck2, point(b.neck2).addScaledVector(up, settle * (.0013 * breath - .004)));
          turn(b.neck2, side, rest * settle);
          turn(b.head, side, .83 * rest * settle);
          turn(b.head, up, .064 * settle * Math.sin(t * .38 + .21 * Math.sin(t)));
        }
        const second = t >= 1608;
        const start = second ? 1608 : 1390, release = second ? 1611 : 1405;
        const end = second ? 1615 : 1410;
        const strength = Math.sqrt(reaction);
        const cue = envelope(t, start, start + .12, start + .48, start + .8);
        const chase = envelope(t, release - .55, release - .29, release + .5, end);
        attention = strength * envelope(t, start + .12, start + .76, end - 1.2, end);
        target = actor('aye');
        pitchLimit = .81;
        right = -.58 * strength * (cue + chase);
        left = .16 * strength * chase + .20 * settle * envelope(t % 13.71, 4.3, 4.44, 4.6, 4.97);
        right -= .17 * settle * envelope(t % 18.97, 9.1, 9.33, 9.8, 10.12);
        roll = -.094 * attention;
        bend = -.50 * strength * envelope(t, release - .32, release + .24, end - 1.2, end);
      } else {
        const still = 1 - ease(t, 33.6, 35);
        // The authored idle clip is the body reference. The earlier R22
        // director overlay splayed the shoulders and narrowed the thorax in
        // every ordinary idle frame. Keep that overlay opt-in for shot
        // comparisons while the default uses the native body pose.
        if (poseMode==='director')
          loadForequarters(side, up, (.72 + .13 * Math.sin(.61 * t)) * still, .42 * still, breath * still, 0);
        target = actor('aye');
        attention = (.54 + .16 * Math.sin(.46 * t)) * still;
        pitchLimit = .44;
        roll = .067 * Math.sin(.74 * t) * still;
        left = .27 * envelope(t, 3.38, 3.51, 3.66, 4.12);
        right = -.29 * envelope(t, 16.04, 16.24, 16.74, 17.36);
      }

      if (target && attention > 0) {
        const eyes = b.head.localToWorld(eyeMidpoint.clone());
        const look = forward.clone().applyQuaternion(orient(b.head));
        const toward = target.sub(eyes).normalize();
        const down = v => -Math.asin(clamp(v.dot(up), -1, 1));
        const pitch = (clamp(down(toward), -.18, pitchLimit) - down(look)) * attention;
        const yaw = clamp(toward.dot(side) - look.dot(side), -.68, .68) * attention + bend;
        // The head pivot is high in the skull. Move the base of the neck
        // around the lower cervical joint before applying the final angle.
        const lever = V(-.009, .063, 0).applyQuaternion(basis);
        const sweep = lever.clone().applyAxisAngle(side, pitch * .79).sub(lever);
        place(b.neck2, point(b.neck2).add(sweep));
        turn(b.neck2, side, pitch * .46);
        turn(b.neck2, up, yaw * .43);
        turn(b.head, side, pitch * .54);
        turn(b.head, up, yaw * .57);
        turn(b.head, front, roll);
      }
      // Swivel in head space so the pinnae follow the tilted skull.
      const vertical = V(0, 1, 0).transformDirection(bind).applyQuaternion(orient(b.head));
      turn(b.earL_01, vertical, left);
      turn(b.earR_01, vertical, right);
      group.updateMatrixWorld(true);
    }

    const previous = rig.update;
    rig.update = function (q, ...args) {
      restore();
      const result = previous.call(this, q, ...args);
      animate(q);
      return result;
    };
    const preview = rig.previewNativeClip;
    if (preview) rig.previewNativeClip = function (...args) {
      restore();
      return preview.apply(this, args);
    };
    installed.add(rig);
  }
  root.EP01TabbyLife = {
    apply,
    skull,
    gazeMidpoint,
    facePoint: new URLSearchParams(root.location?.search||'').get('catFace')==='natural'
      ? ((x,y,z)=>[x,y,z]) : skull
  };
})(window);
