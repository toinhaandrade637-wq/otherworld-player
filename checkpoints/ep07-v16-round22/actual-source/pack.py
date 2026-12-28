from pathlib import Path
names=['three.min.js','materials.js','photo_pbr.js','photo_rock.js','sky_hdr.js','scan_rocks.js','photo_planks.js','cargo-demo.js','terrain_clip.js','islands.js','ship.js','hero.js','return.js','inspection-carrier.js','inspection-lin-director.js','paper-return.js','director-paper.js','stage2_blocking.js','director-inspection.js','mechanisms.js','darkbox.js','central_transfer.js','exact-local-batch.js','state.js','water.js','walk.js','contact.js','characters.js','preflight_story.js','mirror_tour.js','passenger-camera.js','hero_camera.js','island_nav.js','walk-spawns.js','connected_spawn12.js','free_ship_nav.js','island_walk_ui.js','phone-instances.js','far-static.js','far-static-mechanism.js','outer-coast.js','mooring.js','main.js']
s=Path('shell.html').read_text()
js='\n'.join(Path(x).read_text() for x in names if Path(x).exists())
# the library does not embed any reference photo inside the scene
Path('EP07_镜像群岛_V15_candidate.html').write_text(s.replace('<!--SCRIPTS-->','<script>\n'+js+'\n</script>'))
