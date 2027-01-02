extends SceneTree


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args.size() != 1:
		push_error("Provide a runtime notices output path")
		quit(1)
		return
	var output := FileAccess.open(args[0], FileAccess.WRITE)
	if output == null:
		push_error("Could not write runtime notices: " + error_string(FileAccess.get_open_error()))
		quit(1)
		return

	output.store_line("Godot Engine " + str(Engine.get_version_info().string))
	output.store_line(Engine.get_license_text())
	for component: Dictionary in Engine.get_copyright_info():
		output.store_line("\n" + component.name)
		for part: Dictionary in component.parts:
			for entry: String in part.copyright:
				output.store_line(entry)
			output.store_line(part.license)
	var licenses := Engine.get_license_info()
	for license_id: String in licenses:
		output.store_line("\n" + license_id + "\n" + licenses[license_id])
	output.close()
	quit()
