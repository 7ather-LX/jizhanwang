extends SceneTree

func _init():
	call_deferred("_run")

func press_key(code, frames):
	var ev = InputEventKey.new()
	ev.scancode = code
	ev.pressed = true
	Input.parse_input_event(ev)
	for i in range(frames):
		yield(self, "idle_frame")
	ev.pressed = false
	Input.parse_input_event(ev)

func _run():
	var scene = load("res://Main.tscn").instance()
	get_root().add_child(scene)
	for i in range(150):
		yield(self, "idle_frame")
	press_key(KEY_U, 3)
	for i in range(30):
		yield(self, "idle_frame")
	press_key(KEY_I, 3)
	for i in range(40):
		yield(self, "idle_frame")
	press_key(KEY_P, 3)
	for i in range(40):
		yield(self, "idle_frame")
	press_key(KEY_UP, 3)
	for i in range(30):
		yield(self, "idle_frame")
	var img = get_root().get_texture().get_data()
	img.flip_y()
	img.save_png("res://_validation_2p.png")
	print("VALIDATION_2P_DONE")
	quit(0)
