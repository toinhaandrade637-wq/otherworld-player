from pathlib import Path
names=['three.min.js','materials.js','photo_pbr.js','photo_rock.js','sky_hdr.js','scan_rocks.js','photo_planks.js','islands.js','ship.js','hero.js','return.js','mechanisms.js','darkbox.js','central_transfer.js','state.js','water.js','walk.js','contact.js','characters.js','mirror_tour.js','hero_camera.js','island_nav.js','free_ship_nav.js','island_walk_ui.js','phone-instances.js','main.js']
s=Path('shell.html').read_text()
js='\n'.join(Path(x).read_text() for x in names if Path(x).exists())
# the library does not embed any reference photo inside the scene
Path('EP07_镜像群岛_V8.html').write_text(s.replace('<!--SCRIPTS-->','<script>\n'+js+'\n</script>'))
