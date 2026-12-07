extends Node

# 第 10 关最终战 3D 段落：讲解石 vs 基米
# 独立运行：godot --path .；被 2D 主程序拉起时通过 --result-path 回传胜负。

var engine = null
var result_path = ""
var skip_dialog = false
var test_mode = false
var test_exit_frame = -1
var test_win = false
var test_kill = false
var test_release_key = -1
var frame_count = 0
var ended = false
var result_mode = false
var result_win = false

var ui_layer
var panel
var name_label
var text_label
var prompt_label
var banner_label
var help_label
var dim_rect
var fade_rect
var fade_alpha = 1.0

var dialog_lines = []
var dialog_idx = 0
var dialog_active = false
var dialog_done = null
var warmup_frames = 0
var music_player = null
var audio_cache = {}
var last_hp = [-1, -1]
var last_state = ["", ""]
var bgm_fade_at = 0
var bgm_target_db = -9.0
var sfx_last = {}
var prewarm = false
var wake_path = ""
var prewarm_ready = false
var wake_requested = false
var prewarm_woken = false
var prewarm_start_ms = 0
var prewarm_poll_ms = 0
var focus_retry_until = 0
var focus_retry_next = 0

var pre_lines = [
	{ "who": "讲解石", "text": "怎么样？！" },
	{ "who": "讲解石", "text": "你个傻福二刺猿，3D 没见过吧" },
	{ "who": "讲解石", "text": "这就是我的最终手段！" },
	{ "who": "基米", "text": "欧你个你个你个！" },
	{ "who": "基米", "text": "老吴！" },
	{ "who": "讲解石", "text": "哈哈哈哈哈哈哈受死吧！" }
]

func _ready():
	_parse_args()
	_build_ui()
	_setup_audio()
	if prewarm:
		ui_layer.visible = false
		OS.window_minimized = true
		prewarm_start_ms = OS.get_ticks_msec()
	call_deferred("_start_battle")

func _setup_audio():
	for n in ["punch_light","punch_medium","punch_heavy","swipe_light","swipe_heavy",
			"ki_blast","parry","special_charge","special_impact","ko","explosion"]:
		var st = load("res://audio/" + n + ".mp3")
		if st:
			if st is AudioStreamMP3:
				st.loop = false
			audio_cache[n] = st
	var bgm = load("res://audio/battle_bgm.mp3")
	if bgm:
		if bgm is AudioStreamMP3:
			bgm.loop = true
		music_player = AudioStreamPlayer.new()
		music_player.stream = bgm
		music_player.volume_db = -60.0
		add_child(music_player)
		if not prewarm:
			music_player.play()
			bgm_fade_at = OS.get_ticks_msec()

func _play_sfx(name, db):
	var st = audio_cache.get(name)
	if st == null:
		return
	var now = OS.get_ticks_msec()
	if sfx_last.has(name) and now - int(sfx_last[name]) < 90:
		return
	sfx_last[name] = now
	var p = AudioStreamPlayer.new()
	p.stream = st
	p.volume_db = db if db != null else -4.0
	add_child(p)
	p.connect("finished", p, "queue_free")
	p.play()
	# 兜底：即使音频回调丢失，也不让播放器节点永久堆积
	get_tree().create_timer(2.5).connect("timeout", p, "queue_free")

func _poll_audio():
	if engine == null or not is_instance_valid(engine):
		return
	var mem = engine._memory
	if mem == null:
		return
	for i in range(2):
		var eid = int(mem.PlayerGet(i, "MainEntity"))
		if eid < 0:
			continue
		var hp = int(mem.EntityGet(eid, "HP"))
		var st = str(mem.EntityGet(eid, "_State"))
		if last_hp[i] >= 0 and hp < last_hp[i]:
			if hp <= 0:
				_play_sfx("ko", -1.0)
			elif i == 0:
				_play_sfx("punch_medium", -3.5)
			else:
				_play_sfx("punch_heavy", -2.5)
		last_hp[i] = hp
		if st != last_state[i]:
			if st.find("5L") >= 0:
				_play_sfx("swipe_light", -7.0)
			elif st.find("5S") >= 0:
				_play_sfx("ki_blast", -5.0)
			elif st.find("5H") >= 0:
				_play_sfx("swipe_heavy", -5.0)
				_play_sfx("special_charge", -7.0)
			elif st.find("5E") >= 0:
				_play_sfx("swipe_light", -10.0)
			last_state[i] = st

func _parse_args():
	var args = OS.get_cmdline_args()
	for i in range(args.size()):
		if args[i] == "--result-path" and i + 1 < args.size():
			result_path = args[i + 1]
		if args[i] == "--prewarm":
			prewarm = true
		if args[i] == "--wake-path" and i + 1 < args.size():
			wake_path = args[i + 1]
		if args[i] == "--skip-dialog":
			skip_dialog = true
		if args[i] == "--smoke-kill":
			test_mode = true
			test_kill = true
			skip_dialog = true
		if args[i] == "--smoke-win":
			test_mode = true
			test_win = true
			skip_dialog = true
		if args[i] == "--smoke":
			test_mode = true
			skip_dialog = true
			test_exit_frame = 260

func _build_ui():
	ui_layer = CanvasLayer.new()
	ui_layer.name = "UI"
	add_child(ui_layer)

	fade_rect = ColorRect.new()
	fade_rect.color = Color(0.02, 0.02, 0.04, 1.0)
	fade_rect.rect_position = Vector2(0, 0)
	fade_rect.rect_size = Vector2(1280, 720)
	fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui_layer.add_child(fade_rect)

	dim_rect = ColorRect.new()
	dim_rect.color = Color(0.02, 0.02, 0.05, 0.35)
	dim_rect.rect_position = Vector2(0, 0)
	dim_rect.rect_size = Vector2(1280, 720)
	dim_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	ui_layer.add_child(dim_rect)
	dim_rect.visible = false

	panel = Panel.new()
	panel.rect_position = Vector2(100, 526)
	panel.rect_size = Vector2(1080, 164)
	var sb = StyleBoxFlat.new()
	sb.bg_color = Color(0.035, 0.035, 0.06, 0.92)
	sb.border_color = Color(0.55, 0.35, 0.85, 0.85)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(8)
	panel.add_stylebox_override("panel", sb)
	ui_layer.add_child(panel)

	name_label = Label.new()
	name_label.rect_position = Vector2(24, 12)
	name_label.rect_size = Vector2(600, 30)
	name_label.add_color_override("font_color", Color(0.85, 0.65, 1.0))
	name_label.add_font_override("font", _font(24, true))
	panel.add_child(name_label)

	text_label = Label.new()
	text_label.rect_position = Vector2(24, 48)
	text_label.rect_size = Vector2(1010, 92)
	text_label.autowrap = true
	text_label.valign = Label.VALIGN_TOP
	text_label.add_color_override("font_color", Color(0.96, 0.94, 0.88))
	text_label.add_font_override("font", _font(22, false))
	panel.add_child(text_label)

	prompt_label = Label.new()
	prompt_label.rect_position = Vector2(870, 132)
	prompt_label.rect_size = Vector2(190, 24)
	prompt_label.align = Label.ALIGN_RIGHT
	prompt_label.text = "H / J 继续"
	prompt_label.add_color_override("font_color", Color(0.68, 0.62, 0.55))
	prompt_label.add_font_override("font", _font(15, false))
	panel.add_child(prompt_label)
	panel.visible = false

	banner_label = Label.new()
	banner_label.rect_position = Vector2(0, 94)
	banner_label.rect_size = Vector2(1280, 120)
	banner_label.align = Label.ALIGN_CENTER
	banner_label.valign = Label.VALIGN_CENTER
	banner_label.add_color_override("font_color", Color(1.0, 0.91, 0.72))
	banner_label.add_font_override("font", _font(54, true))
	banner_label.text = ""
	ui_layer.add_child(banner_label)

	var p1_name = Label.new()
	p1_name.rect_position = Vector2(84, 8)
	p1_name.rect_size = Vector2(260, 30)
	p1_name.text = "基米"
	p1_name.add_color_override("font_color", Color(1.0, 0.82, 0.55))
	p1_name.add_font_override("font", _font(22, true))
	ui_layer.add_child(p1_name)

	var p2_name = Label.new()
	p2_name.rect_position = Vector2(936, 8)
	p2_name.rect_size = Vector2(260, 30)
	p2_name.align = Label.ALIGN_RIGHT
	p2_name.text = "讲解石"
	p2_name.add_color_override("font_color", Color(0.78, 0.62, 1.0))
	p2_name.add_font_override("font", _font(22, true))
	ui_layer.add_child(p2_name)

	help_label = Label.new()
	help_label.rect_position = Vector2(0, 690)
	help_label.rect_size = Vector2(1280, 24)
	help_label.align = Label.ALIGN_CENTER
	help_label.text = "A/D 移动 · K 跳 · S 防御 · J 攻击 · L 冲刺 · U 气功波 · I 必杀"
	help_label.add_color_override("font_color", Color(0.55, 0.56, 0.64))
	help_label.add_font_override("font", _font(15, false))
	ui_layer.add_child(help_label)

func _font(size, bold):
	var f = DynamicFont.new()
	f.size = size
	var d = DynamicFontData.new()
	# 用系统字体，避免依赖外部 ttf
	if File.new().file_exists("C:/Windows/Fonts/msyhbd.ttc") and bold:
		d.font_path = "C:/Windows/Fonts/msyhbd.ttc"
	elif File.new().file_exists("C:/Windows/Fonts/msyh.ttc"):
		d.font_path = "C:/Windows/Fonts/msyh.ttc"
	elif File.new().file_exists("C:/Windows/Fonts/simhei.ttf"):
		d.font_path = "C:/Windows/Fonts/simhei.ttf"
	f.font_data = d
	return f


func _set_engine_paused(v):
	if not (engine and is_instance_valid(engine)):
		return
	engine.set_process(not v)
	engine.set_physics_process(not v)
	engine.set_process_input(not v)
	engine.set_process_unhandled_input(not v)
	for c in engine.get_children():
		if c.has_method("set_process"):
			c.set_process(not v)
		if c.has_method("set_physics_process"):
			c.set_physics_process(not v)

func _start_battle():
	if engine and is_instance_valid(engine):
		engine.queue_free()
	ended = false
	result_mode = false
	frame_count = 0
	var bid = Castagne.baseConfigData.GetBaseBattleInitData()
	bid["online"] = false
	bid["map"] = 0
	bid["music"] = -1
	bid["players"][1]["inputdevice"] = "ai" if test_kill else "k1"
	bid["players"][2]["inputdevice"] = "empty" if test_mode else "ai"
	for pid in [1, 2]:
		var ent = bid["players"][pid]["entities"][1]
		if not ent.has("overrides"):
			ent["overrides"] = {}
		if pid == 1:
			ent["scriptpath"] = "res://fighters/OriginalFighter.casp"
		else:
			ent["scriptpath"] = "res://fighters/Jiangjieshi.casp"
		if test_kill:
			ent["overrides"]["_PhysicsStartPosX"] = -8000 if pid == 1 else 8000
			if pid == 2:
				ent["overrides"]["HP"] = 1
				ent["overrides"]["HPMax"] = 1
	bid["exitcallback"] = funcref(self, "_on_battle_end")
	engine = Castagne.InstanceCastagneEngine(bid, Castagne.baseConfigData)
	_set_engine_paused(true)
	add_child(engine)
	_set_engine_paused(true)
	if test_mode:
		_set_engine_paused(false)
		return
	if skip_dialog:
		_set_engine_paused(false)
		_banner("FIGHT", 1.3)
		return
	warmup_frames = 55
	_set_engine_paused(false)

func _begin_fight():
	if engine and is_instance_valid(engine):
		_set_engine_paused(false)
	_banner("FIGHT", 1.2)

func _on_battle_end(_stateHandle, _caller, argument):
	if ended:
		return
	ended = true
	if engine and is_instance_valid(engine):
		_set_engine_paused(true)
	result_win = false
	if _stateHandle != null and _caller != null:
		var player_eid = _stateHandle.Memory().PlayerGet(0, "MainEntity")
		result_win = (int(_caller) == int(player_eid))
	else:
		result_win = (int(argument) == 1)
	if result_win:
		if test_mode:
			_finish("win")
			return
		_banner("K.O.", 1.15)
		yield(get_tree().create_timer(1.15), "timeout")
		if result_path != "":
			_finish("win")
		else:
			result_mode = true
			_show_result("K.O. · 讲解石 被击破", "J / H 继续")
	else:
		result_mode = true
		_show_result("3D 格斗 · 败北", "J / H 再战　·　K / ESC 返回 2D")

func _show_result(title, hint):
	panel.visible = false
	dim_rect.visible = true
	banner_label.text = title + "\n" + hint
	banner_label.add_color_override("font_color", Color(1.0, 0.72, 0.62))
	banner_label.add_font_override("font", _font(40, true))

func _finish(result):
	_write_result(result)
	get_tree().quit(0 if result == "win" else 1)

func _write_result(result):
	if result_path == "":
		return
	var f = File.new()
	var err = f.open(result_path, File.WRITE)
	if err == OK:
		f.store_string(result)
		f.close()

func _notification(what):
	if what == NOTIFICATION_WM_QUIT_REQUEST:
		if result_path != "" and not result_win:
			_write_result("lose")
		get_tree().quit()

func _process(_dt):
	_poll_audio()
	if music_player != null and bgm_fade_at > 0 and music_player.playing:
		var elapsed = OS.get_ticks_msec() - bgm_fade_at
		if elapsed >= 2000:
			music_player.volume_db = bgm_target_db
			bgm_fade_at = 0
		else:
			var k = float(elapsed) / 2000.0
			var e = k * k * (3.0 - 2.0 * k)
			var target_lin = pow(10.0, bgm_target_db / 20.0)
			music_player.volume_db = linear2db(max(0.001, target_lin * e))
	if warmup_frames > 0:
		warmup_frames -= 1
		if warmup_frames == 0:
			_set_engine_paused(true)
			prewarm_ready = true
			if prewarm:
				if wake_requested:
					_wake_from_prewarm()
			else:
				show_dialogue(pre_lines, funcref(self, "_begin_fight"))
	if prewarm_woken and OS.get_ticks_msec() < focus_retry_until:
		var ft = OS.get_ticks_msec()
		if ft >= focus_retry_next:
			focus_retry_next = ft + 140
			OS.move_window_to_foreground()
	if prewarm and not prewarm_woken:
		prewarm_poll_ms += _dt * 1000.0
		if prewarm_poll_ms > 120:
			prewarm_poll_ms = 0
			var wf = File.new()
			if wake_path != "" and wf.file_exists(wake_path):
				wake_requested = true
				if prewarm_ready:
					_wake_from_prewarm()
		if OS.get_ticks_msec() - prewarm_start_ms > 300000:
			_write_result("lose")
			get_tree().quit()
	if fade_alpha > 0:
		fade_alpha = max(0.0, fade_alpha - _dt / 0.65)
		fade_rect.color = Color(0.02, 0.02, 0.04, fade_alpha)
	if test_mode:
		frame_count += 1
		if test_win and frame_count == 20:
			_on_battle_end(null, null, 1)
		if test_exit_frame > 0 and frame_count >= test_exit_frame:
			if result_path != "":
				_write_result("test")
			get_tree().quit()

func _input(event):
	if not (event is InputEventKey) or not event.pressed or event.echo:
		return
	if dialog_active:
		if event.scancode in [KEY_H, KEY_J, KEY_ENTER, KEY_SPACE, KEY_KP_1]:
			_advance_dialogue()
			get_tree().set_input_as_handled()
		return
	if result_mode:
		if result_win:
			if event.scancode in [KEY_H, KEY_J, KEY_ENTER, KEY_KP_1]:
				_finish("win")
			elif event.scancode in [KEY_ESCAPE, KEY_K]:
				_finish("lose")
		else:
			if event.scancode in [KEY_H, KEY_J, KEY_ENTER, KEY_KP_1]:
				_restart_battle()
			elif event.scancode in [KEY_ESCAPE, KEY_K]:
				_finish("lose")
		get_tree().set_input_as_handled()

func _restart_battle():
	banner_label.text = ""
	dim_rect.visible = false
	result_mode = false
	_start_battle()

func show_dialogue(lines, done):
	dialog_lines = lines
	dialog_idx = 0
	dialog_done = done
	dialog_active = true
	panel.visible = true
	dim_rect.visible = true
	help_label.visible = false
	_show_line()
	# 暂停战斗输入（引擎本身保持暂停）
	if engine and is_instance_valid(engine):
		_set_engine_paused(true)

func _show_line():
	if dialog_idx >= dialog_lines.size():
		return
	var ln = dialog_lines[dialog_idx]
	name_label.text = str(ln["who"])
	text_label.text = str(ln["text"])

func _advance_dialogue():
	dialog_idx += 1
	if dialog_idx >= dialog_lines.size():
		dialog_active = false
		panel.visible = false
		dim_rect.visible = false
		help_label.visible = true
		var cb = dialog_done
		dialog_done = null
		if cb != null:
			cb.call_func()
	else:
		_show_line()

func _wake_from_prewarm():
	if prewarm_woken:
		return
	prewarm_woken = true
	ui_layer.visible = true
	fade_alpha = 1.0
	fade_rect.color = Color(0.02, 0.02, 0.04, 1.0)
	OS.window_minimized = false
	OS.window_fullscreen = true
	OS.move_window_to_foreground()
	focus_retry_until = OS.get_ticks_msec() + 5000
	focus_retry_next = 0
	if music_player != null:
		music_player.volume_db = -60.0
		bgm_fade_at = OS.get_ticks_msec()
		if not music_player.playing:
			music_player.play()
	show_dialogue(pre_lines, funcref(self, "_begin_fight"))
	var f = File.new()
	if wake_path != "" and f.open(wake_path + ".shown", File.WRITE) == OK:
		f.store_string("shown")
		f.close()

func _banner(text, dur):
	banner_label.text = text
	banner_label.add_color_override("font_color", Color(1.0, 0.90, 0.66))
	banner_label.add_font_override("font", _font(64, true))
	banner_label.modulate = Color(1, 1, 1, 1)
	var t = get_tree().create_timer(dur)
	t.connect("timeout", self, "_clear_banner")

func _clear_banner():
	if not dialog_active:
		banner_label.text = ""
