extends SceneTree
func _init():
	call_deferred("_run")
func dump(n, d):
	if d > 10: return
	if n is Camera or (n is MeshInstance and (n.name == "Body" or n.name == "RockBody")):
		print("DNODE ", n.get_path(), " type=", n.get_class(), " pos=", n.global_transform.origin, " vis=", n.visible)
	for c in n.get_children(): dump(c, d + 1)
func _run():
	var scene = load("res://Main.tscn").instance()
	get_root().add_child(scene)
	for i in range(70):
		yield(self, "idle_frame")
	dump(get_root(), 0)
	var img = get_root().get_texture().get_data()
	img.flip_y()
	img.save_png("res://_dialog.png")
	print("DIALOG_DONE")
	quit(0)
