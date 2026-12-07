extends SceneTree

# 确定性验证：等 Intro 结束 → 轻击 → 气功波 → 变身 → 存截图 → 退出。
func _init():
	call_deferred("_run")

func pstate():
	var eng = get_root().find_node("CastagneEngine", true, false)
	if eng == null: return "noeng"
	var eid = eng._memory.PlayerGet(0, "MainEntity")
	return str(eng._memory.EntityGet(eid, "_State"))

func press_key(code, frames):
	var ev = InputEventKey.new()
	ev.scancode = code
	ev.pressed = true
	Input.parse_input_event(ev)
	for i in range(frames):
		yield(self, "idle_frame")
	ev.pressed = false
	Input.parse_input_event(ev)

func _dump_tree(n, d):
	if d > 10: return
	if n is Camera or (n is MeshInstance) or n.name == "Aura" or n.name.begins_with("Hole"):
		var extra = " visible=" + str(n.visible)
		if n is MeshInstance and n.material_override:
			extra += " mat=" + str(n.material_override.albedo_color)
		if n is Camera:
			extra = " fov=" + str(n.fov) + " current=" + str(n.current)
		print("NODE ", n.get_path(), " type=", n.get_class(), " pos=", n.global_transform.origin, " scale=", n.global_transform.basis.get_scale(), extra)
	for c in n.get_children():
		_dump_tree(c, d + 1)

func _run():
	var scene = load("res://Main.tscn").instance()
	get_root().add_child(scene)
	for i in range(350):
		yield(self, "idle_frame")
	press_key(KEY_J, 3)
	print("STATE_J ", pstate())
	for i in range(40):
		yield(self, "idle_frame")
	press_key(KEY_U, 3)
	print("STATE_U ", pstate())
	for i in range(40):
		yield(self, "idle_frame")
	press_key(KEY_I, 3)
	print("STATE_I ", pstate())
	for i in range(40):
		yield(self, "idle_frame")
	press_key(KEY_L, 3)
	print("STATE_L ", pstate())
	for i in range(30):
		yield(self, "idle_frame")
	for n in get_root().get_children():
		_dump_tree(n, 0)
	var img = get_root().get_texture().get_data()
	img.flip_y()
	img.save_png("res://_validation.png")
	print("VALIDATION_DONE: intro/light/ki-blast/transform")
	quit(0)
