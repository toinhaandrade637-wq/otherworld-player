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

  // In the V37 bind pose one cheek runs out to +123 mm while its partner
  // stops at -85 mm. This lobe folds against the neck in the down-look.
  // Fair the contour once in bind space. Preserve UV seams, all five native
  // morph indices, the eyelids, nose and the measured vibrissa attachment pads.
  function cheeks(T, geometry) {
    const {position: p, normal: n} = geometry.attributes;
    const jacobian = new T.Matrix3(), normal = new T.Vector3();
    const delta = (x, y, z) => {
      const lobe = ease(x, .026, .137) * envelope(y, .31, .388, .405, .498)
        * envelope(z, .23, .339, .42, .475);
      const side = x + .009;
      const cushion = envelope(Math.abs(side), .038, .065, .069, .106)
        * envelope(y, .398, .434, .456, .484) * envelope(z, .389, .464, .481, .495);
      // Fill the pinched transition between the chin and breast.
      const ruff = envelope(y,.313,.372,.385,.432)*envelope(z,.321,.394,.422,.466)
        *(1-ease(Math.abs(side),.025,.079));
      const left = ease(-x,.033,.092)*envelope(y,.345,.405,.431,.490)*envelope(z,.32,.395,.432,.487);
      return [-.043*lobe+.006*left+.003*Math.sign(side)*cushion,.006*cushion+.017*ruff];
    };
    const h = .00005;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (y <= .31 || y >= .498 || z <= .23 || z >= .495) continue;
      const [dx, dz] = delta(x,y,z);
      if (!dx && !dz) continue;
      p.setXYZ(i, x + dx, y, z + dz);
      // Inverse transpose of the local deformation gradient retains the
      // imported smooth normals across coincident, split UV boundaries.
      const X = delta(x+h,y,z), Y = delta(x,y+h,z), Z = delta(x,y,z+h);
      jacobian.set(1+(X[0]-dx)/h, (Y[0]-dx)/h, (Z[0]-dx)/h,
        0, 1, 0, (X[1]-dz)/h, (Y[1]-dz)/h, 1+(Z[1]-dz)/h);
      normal.fromBufferAttribute(n,i).applyMatrix3(jacobian.invert().transpose()).normalize();
      n.setXYZ(i,normal.x,normal.y,normal.z);
    }
    p.needsUpdate = n.needsUpdate = true;
  }

  function apply(T, rig, skin) {
    if (installed.has(rig)) return;
    const {bones: b, group} = rig;
    cheeks(T, skin.geometry);
    const V = (...p) => new T.Vector3(...p), Q = () => new T.Quaternion();
    const headIndex = skin.skeleton.bones.indexOf(b.head);
    const bind = skin.skeleton.boneInverses[headIndex].clone().multiply(skin.bindMatrix);
    const eyeMidpoint = V(-.0175, .5095, .4735).applyMatrix4(bind);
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
  root.EP01TabbyLife = {apply};
})(window);
