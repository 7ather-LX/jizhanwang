extends SceneTree
func _init():
	call_deferred("_run")
func _run():
	var scene = load("res://Main.tscn").instance()
	get_root().add_child(scene)
	for i in range(92):
		yield(self, "idle_frame")
	var img = get_root().get_texture().get_data()
	img.flip_y()
	img.save_png("res://_pose.png")
	print("POSE_DONE")
	quit(0)
