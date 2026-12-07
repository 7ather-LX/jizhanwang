extends SceneTree

# 原创程序化 3D 资源生成器：不使用 Castagne 自带 fighters/editor/icons 素材。

func own_recursive(node, owner):
	for c in node.get_children():
		c.owner = owner
		own_recursive(c, owner)

func mat(color, unshaded = false):
	var m = SpatialMaterial.new()
	m.albedo_color = color
	m.flags_unshaded = unshaded
	return m

func mesh_part(parent, node_name, mesh, pos, material):
	var n = MeshInstance.new()
	n.name = node_name
	n.mesh = mesh
	n.translation = pos
	n.material_override = material
	parent.add_child(n)
	return n

func limb(parent, node_name, pos, material, size):
	var pivot = Spatial.new()
	pivot.name = node_name
	pivot.translation = pos
	parent.add_child(pivot)
	var b = CubeMesh.new()
	b.size = size
	mesh_part(pivot, "Mesh", b, Vector3(0, -size.y * 0.5, 0), material)
	return pivot

func anim(name, length, loop, tracks):
	var a = Animation.new()
	a.length = length
	a.loop = loop
	for item in tracks:
		var tr = a.add_track(Animation.TYPE_VALUE)
		a.track_set_path(tr, NodePath(item[0]))
		for key in item[1]:
			a.track_insert_key(tr, key[0], key[1])
	return a

func cat_leg(parent, node_name, pos, mat_body, mat_paw):
	var pivot = Spatial.new()
	pivot.name = node_name
	pivot.translation = pos
	parent.add_child(pivot)
	var leg = CylinderMesh.new()
	leg.top_radius = 0.095
	leg.bottom_radius = 0.080
	leg.height = 0.52
	leg.radial_segments = 10
	mesh_part(pivot, "Leg", leg, Vector3(0, -0.26, 0), mat_body)
	var paw = SphereMesh.new()
	paw.radius = 0.13
	paw.height = 0.24
	paw.radial_segments = 14
	paw.rings = 8
	var pn = mesh_part(pivot, "Paw", paw, Vector3(0.055, -0.53, 0), mat_paw)
	pn.scale = Vector3(1.10, 0.66, 1.0)
	return pivot

func make_fighter(path, variant):
	var root = Spatial.new()
	root.name = "OriginalFighter"
	var rig = Spatial.new()
	rig.name = "Rig"
	root.add_child(rig)

	# 三花猫配色：白底 + 橘/黑斑；蓝猫变体给本地双人用
	var white = mat(Color(0.95, 0.93, 0.87))
	var orange = mat(Color(0.93, 0.43, 0.14))
	var dark = mat(Color(0.09, 0.10, 0.13))
	var pink = mat(Color(0.91, 0.53, 0.55))
	var eyeW = mat(Color(0.99, 0.98, 0.90))
	var eyeB = mat(Color(0.04, 0.05, 0.06), true)
	var shine = mat(Color(1.0, 1.0, 1.0), true)
	if variant == "blue":
		orange = mat(Color(0.28, 0.55, 0.90))
		dark = mat(Color(0.12, 0.17, 0.28))

	# 横向猫身：不是人形躯干
	var body = SphereMesh.new()
	body.radius = 0.50
	body.height = 1.0
	body.radial_segments = 28
	body.rings = 14
	var bn = mesh_part(rig, "Body", body, Vector3(0, 0.78, 0), white)
	bn.scale = Vector3(1.72, 0.86, 1.04)
	var belly = SphereMesh.new()
	belly.radius = 0.42
	belly.height = 0.84
	belly.radial_segments = 22
	belly.rings = 12
	var bl = mesh_part(rig, "Belly", belly, Vector3(0.06, 0.58, 0), white)
	bl.scale = Vector3(1.55, 0.62, 0.88)

	# 背部三花斑
	var p1 = SphereMesh.new(); p1.radius = 0.42; p1.height = 0.84; p1.radial_segments = 18; p1.rings = 9
	var pn1 = mesh_part(rig, "PatchOrange", p1, Vector3(0.24, 1.10, 0.17), orange); pn1.scale = Vector3(0.72, 0.22, 0.58)
	var p2 = SphereMesh.new(); p2.radius = 0.34; p2.height = 0.68; p2.radial_segments = 16; p2.rings = 8
	var pn2 = mesh_part(rig, "PatchDark", p2, Vector3(-0.38, 1.09, -0.20), dark); pn2.scale = Vector3(0.52, 0.22, 0.50)
	var p3 = SphereMesh.new(); p3.radius = 0.26; p3.height = 0.52; p3.radial_segments = 14; p3.rings = 7
	var pn3 = mesh_part(rig, "PatchOrange2", p3, Vector3(-0.24, 1.10, 0.20), orange); pn3.scale = Vector3(0.60, 0.20, 0.46)
	var p4 = SphereMesh.new(); p4.radius = 0.24; p4.height = 0.48; p4.radial_segments = 14; p4.rings = 7
	var pn4 = mesh_part(rig, "HeadPatchOrange", p4, Vector3(0.77, 1.34, 0.13), orange); pn4.scale = Vector3(0.70, 0.26, 0.48)
	var p5 = SphereMesh.new(); p5.radius = 0.20; p5.height = 0.40; p5.radial_segments = 14; p5.rings = 7
	var pn5 = mesh_part(rig, "HeadPatchDark", p5, Vector3(0.97, 1.24, -0.22), dark); pn5.scale = Vector3(0.52, 0.22, 0.38)


	# 猫头、口鼻、猫耳
	var head = SphereMesh.new()
	head.radius = 0.39
	head.height = 0.78
	head.radial_segments = 28
	head.rings = 14
	mesh_part(rig, "Head", head, Vector3(0.90, 1.12, 0), white)
	var muzzle = SphereMesh.new()
	muzzle.radius = 0.26
	muzzle.height = 0.52
	muzzle.radial_segments = 20
	muzzle.rings = 10
	var mn = mesh_part(rig, "Muzzle", muzzle, Vector3(1.14, 1.00, 0), white)
	mn.scale = Vector3(1.0, 0.72, 0.90)
	for side in [-1, 1]:
		var ear = CylinderMesh.new()
		ear.top_radius = 0.0
		ear.bottom_radius = 0.145
		ear.height = 0.40
		ear.radial_segments = 3
		var en = mesh_part(rig, "Ear" + str(side), ear, Vector3(0.84, 1.48, side * 0.21), orange)
		en.rotation_degrees = Vector3(0, 0, side * 8)
		var inner = CylinderMesh.new()
		inner.top_radius = 0.0
		inner.bottom_radius = 0.075
		inner.height = 0.24
		inner.radial_segments = 3
		mesh_part(rig, "EarInner" + str(side), inner, Vector3(0.86, 1.45, side * 0.21), pink)

	# 脸部：眼睛、鼻子、胡须
	for side in [-1, 1]:
		var eye = SphereMesh.new(); eye.radius = 0.085; eye.height = 0.17; eye.radial_segments = 16; eye.rings = 8
		mesh_part(rig, "Eye" + str(side), eye, Vector3(1.20, 1.18, side * 0.145), eyeW)
		var pupil = SphereMesh.new(); pupil.radius = 0.040; pupil.height = 0.08; pupil.radial_segments = 12; pupil.rings = 6
		mesh_part(rig, "Pupil" + str(side), pupil, Vector3(1.265, 1.18, side * 0.145), eyeB)
		var glint = SphereMesh.new(); glint.radius = 0.014; glint.height = 0.028; glint.radial_segments = 8; glint.rings = 4
		mesh_part(rig, "Glint" + str(side), glint, Vector3(1.285, 1.205, side * 0.135), shine)
	var nose = SphereMesh.new(); nose.radius = 0.055; nose.height = 0.11; nose.radial_segments = 12; nose.rings = 6
	mesh_part(rig, "Nose", nose, Vector3(1.345, 1.015, 0), pink)
	for side in [-1, 1]:
		for w in range(3):
			var whisk = CylinderMesh.new(); whisk.top_radius = 0.006; whisk.bottom_radius = 0.006; whisk.height = 0.40; whisk.radial_segments = 5
			var wn = mesh_part(rig, "Whisker" + str(side) + str(w), whisk, Vector3(1.18, 0.98 + w * 0.045, side * 0.26), shine)
			wn.rotation_degrees = Vector3(0, side * (12 + w * 8), 90)

	# 四条猫腿
	var legFR = cat_leg(rig, "LegFR", Vector3(0.56, 0.70, -0.30), white, white)
	var legFL = cat_leg(rig, "LegFL", Vector3(0.56, 0.70, 0.30), white, white)
	var legBR = cat_leg(rig, "LegBR", Vector3(-0.54, 0.70, -0.30), white, white)
	var legBL = cat_leg(rig, "LegBL", Vector3(-0.54, 0.70, 0.30), white, white)
	# 前爪橘色袜子
	for n in [legFR, legFL]:
		if n.get_node_or_null("Paw"):
			n.get_node("Paw").material_override = orange

	# 尾巴：可摆动的枢轴 + 四节
	var tail = Spatial.new(); tail.name = "TailPivot"; tail.translation = Vector3(-0.78, 0.86, 0); rig.add_child(tail)
	for i in range(7):
		var tr = 0.108 - i * 0.007
		var seg = SphereMesh.new(); seg.radius = tr; seg.height = tr * 2; seg.radial_segments = 12; seg.rings = 6
		mesh_part(tail, "Tail" + str(i), seg, Vector3(-0.10 - i * 0.078, 0.03 + i * 0.072, 0.03 + i * 0.018), dark if i < 3 else orange)
	# 脖子铃铛
	var collar = CylinderMesh.new(); collar.top_radius = 0.30; collar.bottom_radius = 0.30; collar.height = 0.06; collar.radial_segments = 18
	var cn = mesh_part(rig, "Collar", collar, Vector3(0.66, 1.02, 0), mat(Color(0.62, 0.12, 0.14)))
	cn.rotation_degrees.z = 90
	var bell = SphereMesh.new(); bell.radius = 0.075; bell.height = 0.15; bell.radial_segments = 12; bell.rings = 6
	var bellMat = mat(Color(0.95, 0.76, 0.28)); bellMat.emission_enabled = true; bellMat.emission = Color(0.25, 0.16, 0.02)
	mesh_part(rig, "Bell", bell, Vector3(0.72, 0.78, 0), bellMat)

	var ap = AnimationPlayer.new()
	ap.name = "AnimationPlayer"
	ap.playback_process_mode = AnimationPlayer.ANIMATION_PROCESS_MANUAL
	root.add_child(ap)
	var Z = Vector3(0, 0, 0)
	ap.add_animation("idle", anim("idle", 1.2, true, [
		["Rig:translation", [[0.0, Z], [0.6, Vector3(0, 0.035, 0)], [1.2, Z]]],
		["Rig:rotation_degrees", [[0.0, Z], [0.6, Vector3(0, 1.5, 0)], [1.2, Z]]],
		["Rig/Head:rotation_degrees", [[0.0, Z], [0.6, Vector3(0, -3, 1)], [1.2, Z]]],
		["Rig/TailPivot:rotation_degrees", [[0.0, Vector3(0, -12, 0)], [0.6, Vector3(0, 12, 0)], [1.2, Vector3(0, -12, 0)]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Z], [1.2, Z]]], ["Rig/LegFL:rotation_degrees", [[0.0, Z], [1.2, Z]]],
		["Rig/LegBR:rotation_degrees", [[0.0, Z], [1.2, Z]]], ["Rig/LegBL:rotation_degrees", [[0.0, Z], [1.2, Z]]]
	]))
	ap.add_animation("walk", anim("walk", 0.55, true, [
		["Rig:translation", [[0.0, Z], [0.275, Vector3(0, 0.03, 0)], [0.55, Z]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Vector3(0,0,28)], [0.275, Vector3(0,0,-28)], [0.55, Vector3(0,0,28)]]],
		["Rig/LegFL:rotation_degrees", [[0.0, Vector3(0,0,-28)], [0.275, Vector3(0,0,28)], [0.55, Vector3(0,0,-28)]]],
		["Rig/LegBR:rotation_degrees", [[0.0, Vector3(0,0,-24)], [0.275, Vector3(0,0,24)], [0.55, Vector3(0,0,-24)]]],
		["Rig/LegBL:rotation_degrees", [[0.0, Vector3(0,0,24)], [0.275, Vector3(0,0,-24)], [0.55, Vector3(0,0,24)]]],
		["Rig/TailPivot:rotation_degrees", [[0.0, Vector3(0,-16,0)], [0.275, Vector3(0,16,0)], [0.55, Vector3(0,-16,0)]]]
	]))
	ap.add_animation("jump", anim("jump", 0.6, false, [
		["Rig/rotation_degrees", [[0.0, Z], [0.25, Vector3(0,0,-8)], [0.6, Z]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Z], [0.2, Vector3(0,0,-42)], [0.6, Vector3(0,0,-18)]]],
		["Rig/LegFL:rotation_degrees", [[0.0, Z], [0.2, Vector3(0,0,-42)], [0.6, Vector3(0,0,-18)]]],
		["Rig/LegBR:rotation_degrees", [[0.0, Z], [0.2, Vector3(0,0,38)], [0.6, Vector3(0,0,16)]]],
		["Rig/LegBL:rotation_degrees", [[0.0, Z], [0.2, Vector3(0,0,38)], [0.6, Vector3(0,0,16)]]],
		["Rig/TailPivot:rotation_degrees", [[0.0, Z], [0.3, Vector3(0,0,18)], [0.6, Z]]]
	]))
	ap.add_animation("attack", anim("attack", 0.36, false, [
		["Rig:rotation_degrees", [[0.0, Z], [0.10, Vector3(0,0,-8)], [0.36, Z]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Z], [0.10, Vector3(0,0,92)], [0.20, Vector3(0,0,64)], [0.36, Z]]],
		["Rig/Head:rotation_degrees", [[0.0, Z], [0.10, Vector3(0,0,-6)], [0.36, Z]]],
		["Rig/TailPivot:rotation_degrees", [[0.0, Z], [0.10, Vector3(0,18,0)], [0.36, Z]]]
	]))
	ap.add_animation("heavy", anim("heavy", 0.62, false, [
		["Rig:translation", [[0.0, Z], [0.18, Vector3(0,0.08,0)], [0.62, Z]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Z], [0.18, Vector3(0,0,105)], [0.34, Vector3(0,0,72)], [0.62, Z]]],
		["Rig/LegFL:rotation_degrees", [[0.0, Z], [0.18, Vector3(0,0,105)], [0.34, Vector3(0,0,72)], [0.62, Z]]],
		["Rig/Head:rotation_degrees", [[0.0, Z], [0.18, Vector3(0,0,-12)], [0.62, Z]]]
	]))
	ap.add_animation("ki", anim("ki", 0.72, false, [
		["Rig:translation", [[0.0, Z], [0.22, Vector3(0,-0.04,0)], [0.72, Z]]],
		["Rig/Head:rotation_degrees", [[0.0, Z], [0.22, Vector3(0,0,-12)], [0.72, Z]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Z], [0.22, Vector3(0,0,34)], [0.72, Z]]],
		["Rig/LegFL:rotation_degrees", [[0.0, Z], [0.22, Vector3(0,0,34)], [0.72, Z]]]
	]))
	ap.add_animation("guard", anim("guard", 0.5, true, [
		["Rig:translation", [[0.0, Vector3(0,-0.04,0)], [0.5, Vector3(0,-0.04,0)]]],
		["Rig/LegFR:rotation_degrees", [[0.0, Vector3(0,0,58)], [0.5, Vector3(0,0,58)]]],
		["Rig/LegFL:rotation_degrees", [[0.0, Vector3(0,0,58)], [0.5, Vector3(0,0,58)]]],
		["Rig/Head:rotation_degrees", [[0.0, Vector3(0,0,-12)], [0.5, Vector3(0,0,-12)]]]
	]))
	ap.add_animation("hit", anim("hit", 0.3, false, [
		["Rig:rotation_degrees", [[0.0, Z], [0.08, Vector3(0,0,13)], [0.3, Z]]],
		["Rig/Head:rotation_degrees", [[0.0, Z], [0.08, Vector3(0,0,10)], [0.3, Z]]]
	]))
	ap.add_animation("dash", anim("dash", 0.3, false, [
		["Rig:rotation_degrees", [[0.0, Vector3(0,0,-16)], [0.3, Vector3(0,0,-16)]]],
		["Rig/TailPivot:rotation_degrees", [[0.0, Vector3(0,0,24)], [0.3, Vector3(0,0,24)]]]
	]))
	ap.add_animation("transform", anim("transform", 0.9, false, [
		["Rig:scale", [[0.0, Vector3(1,1,1)], [0.45, Vector3(1.15,1.15,1.15)], [0.9, Vector3(1.08,1.08,1.08)]]]
	]))
	ap.add_animation("win", anim("win", 1.0, true, [
		["Rig:translation", [[0.0, Z], [0.5, Vector3(0,0.05,0)], [1.0, Z]]],
		["Rig/Head:rotation_degrees", [[0.0, Vector3(0,0,12)], [1.0, Vector3(0,0,12)]]],
		["Rig/TailPivot:rotation_degrees", [[0.0, Vector3(0,-20,0)], [0.5, Vector3(0,20,0)], [1.0, Vector3(0,-20,0)]]]
	]))

	own_recursive(root, root)
	var packed = PackedScene.new()
	packed.pack(root)
	ResourceSaver.save(path, packed)
	root.free()

func make_ki(path):
	var root = Spatial.new()
	root.name = "KiBlast"
	var orb_mesh = SphereMesh.new()
	orb_mesh.radius = 0.34
	orb_mesh.height = 0.68
	orb_mesh.radial_segments = 24
	orb_mesh.rings = 12
	var orb_mat = mat(Color(0.25, 0.85, 1.0), true)
	orb_mat.emission_enabled = true
	orb_mat.emission = Color(0.1, 0.6, 1.0)
	var orb = mesh_part(root, "Orb", orb_mesh, Vector3.ZERO, orb_mat)
	var light = OmniLight.new()
	light.name = "Light"
	light.light_color = Color(0.25, 0.8, 1.0)
	light.light_energy = 1.4
	light.omni_range = 4.0
	root.add_child(light)
	var ap = AnimationPlayer.new()
	ap.name = "AnimationPlayer"
	root.add_child(ap)
	ap.add_animation("spin", anim("spin", 0.6, true, [["Orb:scale", [[0.0, Vector3(1,1,1)], [0.3, Vector3(1.18,1.18,1.18)], [0.6, Vector3(1,1,1)]]]]))
	own_recursive(root, root)
	var packed = PackedScene.new()
	packed.pack(root)
	ResourceSaver.save(path, packed)
	root.free()

func make_stage(path):
	var root = Spatial.new()
	root.name = "Stage"

	var grass_tex = load("res://textures/grass.png")
	var stone_tex = load("res://textures/stone.png")
	var cloth_tex = load("res://textures/cloth.png")

	var grass_mat = mat(Color(0.42, 0.58, 0.39))
	grass_mat.albedo_texture = grass_tex
	grass_mat.uv1_scale = Vector3(14, 14, 1)
	grass_mat.roughness = 0.95
	var stone_mat = mat(Color(0.68, 0.69, 0.74))
	stone_mat.albedo_texture = stone_tex
	stone_mat.uv1_scale = Vector3(6, 6, 1)
	stone_mat.roughness = 0.82
	var stone_dark = mat(Color(0.30, 0.32, 0.38))
	var cloth_mat = mat(Color(0.82, 0.56, 0.48))
	cloth_mat.albedo_texture = cloth_tex
	cloth_mat.uv1_scale = Vector3(1, 2, 1)

	# 草地 + 石制圆台
	var ground = CubeMesh.new()
	ground.size = Vector3(86, 0.30, 70)
	mesh_part(root, "Ground", ground, Vector3(0, -0.42, -5), grass_mat)
	var dais = CylinderMesh.new()
	dais.top_radius = 13.4
	dais.bottom_radius = 14.2
	dais.height = 0.62
	dais.radial_segments = 56
	mesh_part(root, "ArenaDais", dais, Vector3(0, -0.31, 0), stone_mat)
	var rim = CylinderMesh.new()
	rim.top_radius = 13.7
	rim.bottom_radius = 13.7
	rim.height = 0.10
	rim.radial_segments = 56
	mesh_part(root, "ArenaRim", rim, Vector3(0, 0.03, 0), stone_dark)
	# 台面中央的刻纹（几条深色石条）
	for i in range(5):
		var strip = CubeMesh.new()
		strip.size = Vector3(0.18, 0.025, 8.0 - i * 0.8)
		var sn = mesh_part(root, "FloorLine" + str(i), strip, Vector3(-2.0 + i * 1.0, 0.085, 0), stone_dark)
		sn.rotation_degrees.y = 12 - i * 6

	# 场地边缘岩石与草丛
	for i in range(18):
		var a = i * TAU / 18.0 + 0.3
		var rr = 15.0 + (i % 3) * 1.1
		var rock = SphereMesh.new()
		rock.radius = 0.75 + (i % 4) * 0.22
		rock.height = 0.55 + (i % 3) * 0.12
		rock.radial_segments = 7
		rock.rings = 4
		var rn = mesh_part(root, "EdgeRock" + str(i), rock, Vector3(cos(a) * rr, 0.26, sin(a) * rr - 1.0), stone_mat)
		rn.scale = Vector3(1.4, 0.72, 1.0)
		rn.rotation_degrees.y = i * 23
	for i in range(42):
		var a = i * 2.399
		var rr = 15.5 + (i % 5) * 1.6
		var tuft = CylinderMesh.new()
		tuft.top_radius = 0.0
		tuft.bottom_radius = 0.055
		tuft.height = 0.42 + (i % 4) * 0.12
		tuft.radial_segments = 4
		mesh_part(root, "Grass" + str(i), tuft, Vector3(cos(a) * rr, 0.18, sin(a) * rr - 1.0), mat(Color(0.25, 0.48, 0.28)))

	# 两侧石灯 + 暖光；红布幡
	for side in [-1, 1]:
		var pole = CylinderMesh.new()
		pole.top_radius = 0.13
		pole.bottom_radius = 0.18
		pole.height = 2.8
		pole.radial_segments = 10
		mesh_part(root, "Pole" + str(side), pole, Vector3(side * 10.5, 1.4, -2.5), stone_dark)
		var lantern = CubeMesh.new()
		lantern.size = Vector3(0.52, 0.62, 0.52)
		var lm = mat(Color(1.0, 0.64, 0.28))
		lm.emission_enabled = true
		lm.emission = Color(1.0, 0.34, 0.08)
		lm.emission_energy = 1.6
		mesh_part(root, "Lantern" + str(side), lantern, Vector3(side * 10.5, 2.85, -2.5), lm)
		var pl = OmniLight.new()
		pl.name = "LanternLight" + str(side)
		pl.translation = Vector3(side * 10.5, 2.85, -2.5)
		pl.light_color = Color(1.0, 0.48, 0.18)
		pl.light_energy = 1.2
		pl.omni_range = 8.0
		root.add_child(pl)
		var flag = CubeMesh.new()
		flag.size = Vector3(0.05, 1.25, 2.2)
		mesh_part(root, "Banner" + str(side), flag, Vector3(side * 8.4, 3.6, -5.0), cloth_mat)

	# 远景山体：分层上色 + 雪顶
	for i in range(11):
		var mountain = CylinderMesh.new()
		mountain.top_radius = 0.0
		mountain.bottom_radius = 2.6 + (i % 3) * 1.1
		mountain.height = 4.2 + (i % 4) * 1.5
		mountain.radial_segments = 7
		var mx = -30 + i * 5.8
		var mz = -17 - (i % 2) * 3.2
		var mm = mat(Color(0.11 + (i % 3) * 0.025, 0.14 + (i % 2) * 0.03, 0.24 + (i % 3) * 0.03))
		mesh_part(root, "Mountain" + str(i), mountain, Vector3(mx, mountain.height * 0.45 - 0.2, mz), mm)
		# 雪顶
		var cap = CylinderMesh.new()
		cap.top_radius = 0.0
		cap.bottom_radius = mountain.bottom_radius * 0.42
		cap.height = mountain.height * 0.30
		cap.radial_segments = 7
		mesh_part(root, "Snow" + str(i), cap, Vector3(mx, mountain.height * 0.78 - 0.2, mz), mat(Color(0.78, 0.82, 0.92)))

	# 月亮与星点
	var moon_mesh = SphereMesh.new()
	moon_mesh.radius = 1.6
	moon_mesh.height = 3.2
	moon_mesh.radial_segments = 32
	moon_mesh.rings = 16
	var moon_mat = mat(Color(1.0, 0.94, 0.76))
	moon_mat.emission_enabled = true
	moon_mat.emission = Color(0.85, 0.78, 0.58)
	moon_mat.emission_energy = 0.65
	mesh_part(root, "Moon", moon_mesh, Vector3(-12, 9.5, -23), moon_mat)
	var star_mat = mat(Color(0.82, 0.88, 1.0), true)
	star_mat.emission_enabled = true
	star_mat.emission = Color(0.55, 0.65, 1.0)
	for i in range(70):
		var st = SphereMesh.new()
		st.radius = 0.055 + (i % 3) * 0.018
		st.height = st.radius * 2
		st.radial_segments = 6
		st.rings = 3
		var sx = -30 + ((i * 37) % 60)
		var sy = 4.0 + ((i * 19) % 18)
		mesh_part(root, "Star" + str(i), st, Vector3(sx, sy, -26 - (i % 4)), star_mat)

	# 天空与环境
	var sky = ProceduralSky.new()
	sky.sky_top_color = Color(0.025, 0.04, 0.13)
	sky.sky_horizon_color = Color(0.31, 0.25, 0.47)
	sky.ground_bottom_color = Color(0.025, 0.03, 0.06)
	sky.ground_horizon_color = Color(0.20, 0.17, 0.30)
	sky.sun_energy = 0.2
	var env = WorldEnvironment.new()
	env.name = "WorldEnvironment"
	var e = Environment.new()
	e.background_mode = Environment.BG_SKY
	e.background_sky = sky
	e.ambient_light_color = Color(0.42, 0.48, 0.68)
	e.ambient_light_energy = 0.78
	e.fog_enabled = true
	e.fog_color = Color(0.12, 0.12, 0.23)
	e.fog_depth_enabled = true
	e.fog_depth_begin = 16.0
	e.fog_depth_end = 48.0
	e.glow_enabled = true
	e.glow_intensity = 0.75
	e.glow_bloom = 0.12
	env.environment = e
	root.add_child(env)

	# 主光 + 补光（阴影让石台和猫落地）
	var sun = DirectionalLight.new()
	sun.name = "MoonLight"
	sun.rotation_degrees = Vector3(-52, -28, 0)
	sun.light_color = Color(1.0, 0.90, 0.78)
	sun.light_energy = 1.15
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 46
	root.add_child(sun)
	var fill = OmniLight.new()
	fill.name = "Fill"
	fill.translation = Vector3(0, 6, 4)
	fill.light_color = Color(0.40, 0.62, 1.0)
	fill.light_energy = 0.62
	fill.omni_range = 26
	root.add_child(fill)
	var purple = OmniLight.new()
	purple.name = "PurpleRim"
	purple.translation = Vector3(-8, 4.5, -4)
	purple.light_color = Color(0.62, 0.30, 1.0)
	purple.light_energy = 1.15
	purple.omni_range = 18
	root.add_child(purple)

	own_recursive(root, root)
	var packed = PackedScene.new()
	packed.pack(root)
	ResourceSaver.save(path, packed)
	root.free()

func make_stone(path):
	var root = Spatial.new()
	root.name = "Jiangjieshi"
	var rig = Spatial.new()
	rig.name = "Rig"
	root.add_child(rig)
	var rock_mat = mat(Color(0.34, 0.36, 0.41))
	var dark = mat(Color(0.055, 0.06, 0.08))
	var rim_mat = mat(Color(0.52, 0.54, 0.59))
	var glow = mat(Color(0.62, 0.30, 1.0), true)
	glow.emission_enabled = true
	glow.emission = Color(0.36, 0.08, 0.75)

	# 原创低多边形岩体（九边形柱体 + 顶部岩块，避免规则球体）
	var rock_mesh = CylinderMesh.new()
	rock_mesh.top_radius = 0.58
	rock_mesh.bottom_radius = 1.06
	rock_mesh.height = 1.90
	rock_mesh.radial_segments = 9
	var rock = mesh_part(rig, "RockBody", rock_mesh, Vector3(0, 0.95, 0), rock_mat)
	rock.scale = Vector3(1.0, 1.0, 0.88)
	rock.rotation_degrees.y = 10
	var cap_mesh = CylinderMesh.new()
	cap_mesh.top_radius = 0.12
	cap_mesh.bottom_radius = 0.62
	cap_mesh.height = 0.48
	cap_mesh.radial_segments = 7
	var cap = mesh_part(rig, "RockCap", cap_mesh, Vector3(-0.08, 2.02, 0.03), rock_mat)
	cap.rotation_degrees = Vector3(0, 18, -8)

	# 正面蜂窝扬声器孔（参考图特征），六边形压面 + 黑色内腔
	var holes = [
		[Vector3(0.93, 1.38, -0.42), 0.20], [Vector3(1.04, 1.05, -0.05), 0.25],
		[Vector3(0.98, 1.40, 0.34), 0.19], [Vector3(0.94, 0.72, -0.48), 0.22],
		[Vector3(1.05, 0.70, -0.02), 0.27], [Vector3(0.96, 0.74, 0.43), 0.21],
		[Vector3(0.72, 1.08, 0.72), 0.18]
	]
	for i in range(holes.size()):
		var pos = holes[i][0]
		var r = holes[i][1]
		var rim = CylinderMesh.new()
		rim.top_radius = r + 0.045; rim.bottom_radius = r + 0.045; rim.height = 0.055; rim.radial_segments = 6
		var rn = mesh_part(rig, "HoleRim" + str(i), rim, pos, rim_mat)
		rn.rotation_degrees.z = 90
		var inner = CylinderMesh.new()
		inner.top_radius = r; inner.bottom_radius = r; inner.height = 0.062; inner.radial_segments = 6
		var inn = mesh_part(rig, "Hole" + str(i), inner, pos + Vector3(0.035, 0, 0), dark)
		inn.rotation_degrees.z = 90
	# 摄像机正面（+Z）也铺一套蜂窝孔：格斗是侧视，正面细节必须朝屏幕
	var front_holes = [
		[Vector3(-0.42, 1.40, 0.93), 0.19], [Vector3(-0.02, 1.07, 1.02), 0.25],
		[Vector3(0.40, 1.42, 0.95), 0.18], [Vector3(-0.50, 0.74, 0.92), 0.21],
		[Vector3(0.00, 0.70, 1.03), 0.27], [Vector3(0.45, 0.76, 0.94), 0.20],
		[Vector3(0.68, 1.08, 0.72), 0.17]
	]
	for i in range(front_holes.size()):
		var fpos = front_holes[i][0]
		var fr = front_holes[i][1]
		var frim = CylinderMesh.new()
		frim.top_radius = fr + 0.045; frim.bottom_radius = fr + 0.045; frim.height = 0.055; frim.radial_segments = 6
		var frn = mesh_part(rig, "FrontRim" + str(i), frim, fpos, rim_mat)
		frn.rotation_degrees.x = 90
		var fin = CylinderMesh.new()
		fin.top_radius = fr; fin.bottom_radius = fr; fin.height = 0.062; fin.radial_segments = 6
		var finn = mesh_part(rig, "FrontHole" + str(i), fin, fpos + Vector3(0, 0, 0.035), dark)
		finn.rotation_degrees.x = 90
	# 侧面大蜂窝孔
	var side_rim = CylinderMesh.new(); side_rim.top_radius = 0.34; side_rim.bottom_radius = 0.34; side_rim.height = 0.06; side_rim.radial_segments = 6
	var srn = mesh_part(rig, "SideRim", side_rim, Vector3(-0.18, 0.92, -0.98), rim_mat); srn.rotation_degrees.x = 90
	var side = CylinderMesh.new(); side.top_radius = 0.29; side.bottom_radius = 0.29; side.height = 0.07; side.radial_segments = 6
	var sn = mesh_part(rig, "SideHole", side, Vector3(-0.18, 0.92, -1.02), dark); sn.rotation_degrees.x = 90

	# 雷光眼（正面朝屏幕）
	for ex in [-1, 1]:
		var eye = CubeMesh.new(); eye.size = Vector3(0.20, 0.075, 0.08)
		mesh_part(rig, "Eye" + str(ex), eye, Vector3(ex * 0.24, 1.62, 0.96), glow)
	# 悬浮碎岩
	for i in range(5):
		var chip = CubeMesh.new(); chip.size = Vector3(0.16, 0.13, 0.18)
		var cn = mesh_part(rig, "Chip" + str(i), chip, Vector3(cos(i * TAU / 5) * 1.35, 0.55 + i * 0.25, sin(i * TAU / 5) * 1.35), rock_mat)
		cn.rotation_degrees = Vector3(i * 23, i * 41, i * 17)

	var ap = AnimationPlayer.new(); ap.name = "AnimationPlayer"; ap.playback_process_mode = AnimationPlayer.ANIMATION_PROCESS_MANUAL; root.add_child(ap)
	ap.add_animation("idle", anim("idle", 1.4, true, [
		["Rig:translation", [[0.0, Vector3(0,0,0)], [0.7, Vector3(0,0.08,0)], [1.4, Vector3(0,0,0)]]],
		["Rig:rotation_degrees", [[0.0, Vector3(0,0,0)], [0.7, Vector3(0,3,1)], [1.4, Vector3(0,0,0)]]]
	]))
	ap.add_animation("walk", anim("walk", 0.6, true, [["Rig:rotation_degrees", [[0.0, Vector3(0,-3,0)], [0.3, Vector3(0,3,0)], [0.6, Vector3(0,-3,0)]]]]))
	ap.add_animation("jump", anim("jump", 0.6, false, [["Rig:rotation_degrees", [[0.0, Vector3(0,0,0)], [0.3, Vector3(0,0,-8)], [0.6, Vector3(0,0,0)]]]]))
	ap.add_animation("attack", anim("attack", 0.4, false, [["Rig:rotation_degrees", [[0.0, Vector3(0,0,0)], [0.12, Vector3(0,0,-14)], [0.4, Vector3(0,0,0)]]]]))
	ap.add_animation("heavy", anim("heavy", 0.7, false, [
		["Rig:translation", [[0.0, Vector3(0,0,0)], [0.25, Vector3(0,0.22,0)], [0.7, Vector3(0,0,0)]]],
		["Rig:rotation_degrees", [[0.0, Vector3(0,0,0)], [0.25, Vector3(0,0,10)], [0.7, Vector3(0,0,0)]]]
	]))
	ap.add_animation("ki", anim("ki", 0.8, false, [
		["Rig:scale", [[0.0, Vector3(1,1,1)], [0.4, Vector3(1.08,1.08,1.08)], [0.8, Vector3(1,1,1)]]]
	]))
	ap.add_animation("guard", anim("guard", 0.6, true, [["Rig:scale", [[0.0, Vector3(0.96,0.96,0.96)], [0.6, Vector3(0.96,0.96,0.96)]]]]))
	ap.add_animation("hit", anim("hit", 0.3, false, [["Rig:rotation_degrees", [[0.0, Vector3(0,0,0)], [0.08, Vector3(0,0,12)], [0.3, Vector3(0,0,0)]]]]))
	ap.add_animation("dash", anim("dash", 0.3, false, [["Rig:rotation_degrees", [[0.0, Vector3(0,-14,0)], [0.3, Vector3(0,-14,0)]]]]))
	ap.add_animation("transform", anim("transform", 1.0, false, [
		["Rig:scale", [[0.0, Vector3(1,1,1)], [0.5, Vector3(1.18,1.18,1.18)], [1.0, Vector3(1.08,1.08,1.08)]]]
	]))
	ap.add_animation("win", anim("win", 1.0, true, [["Rig:rotation_degrees", [[0.0, Vector3(0,-4,0)], [1.0, Vector3(0,4,0)]]]]))
	own_recursive(root, root)
	var packed = PackedScene.new(); packed.pack(root); ResourceSaver.save(path, packed); root.free()

func _init():
	make_fighter("res://models/OriginalFighter.tscn", "orange")
	make_fighter("res://models/OriginalFighterBlue.tscn", "blue")
	make_stone("res://models/Jiangjieshi.tscn")
	make_ki("res://models/KiBlast.tscn")
	make_stage("res://stages/OriginalStage.tscn")
	print("ORIGINAL_ASSETS_GENERATED")
	quit(0)
