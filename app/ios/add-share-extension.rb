# Adds the "Yum Yum" share-sheet extension (ios/App/ShareExtension) to the Xcode project, embedded in the app.
# Run once (it does nothing if the target is already there): ruby ios/add-share-extension.rb
require 'xcodeproj'

path = File.join(__dir__, 'App', 'App.xcodeproj')
project = Xcodeproj::Project.open(path)
if project.targets.any? { |t| t.name == 'ShareExtension' }
  puts 'ShareExtension is already in the project'
  exit 0
end

app = project.targets.find { |t| t.name == 'App' } or abort('no App target')
app_settings = app.build_configurations.first.build_settings

ext = project.new_target(:app_extension, 'ShareExtension', :ios, '15.0', nil, :swift)
group = project.main_group.find_subpath('ShareExtension', true)
group.set_source_tree('<group>')
group.set_path('ShareExtension')
ext.add_file_references([group.new_reference('ShareViewController.swift')])
group.new_reference('Info.plist')

ext.build_configurations.each do |c|
  s = c.build_settings
  s['PRODUCT_BUNDLE_IDENTIFIER'] = 'io.github.worstpoetgit.yumyum.share'
  s['PRODUCT_NAME'] = '$(TARGET_NAME)'
  s['INFOPLIST_FILE'] = 'ShareExtension/Info.plist'
  s['GENERATE_INFOPLIST_FILE'] = 'NO'
  s['SWIFT_VERSION'] = '5.0'
  s['IPHONEOS_DEPLOYMENT_TARGET'] = '15.0'
  s['TARGETED_DEVICE_FAMILY'] = '1,2'
  s['MARKETING_VERSION'] = app_settings['MARKETING_VERSION']
  s['CURRENT_PROJECT_VERSION'] = app_settings['CURRENT_PROJECT_VERSION']
  s['SKIP_INSTALL'] = 'YES'
  s['APPLICATION_EXTENSION_API_ONLY'] = 'YES' # required for extensions; the app is opened through the responder chain
  s['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  s['CODE_SIGN_STYLE'] = 'Automatic'
end

# the app carries the extension inside it (App.app/PlugIns/ShareExtension.appex) and builds it first
embed = app.new_copy_files_build_phase('Embed Foundation Extensions')
embed.symbol_dst_subfolder_spec = :plug_ins
bf = embed.add_file_reference(ext.product_reference, true)
bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
app.add_dependency(ext)

project.save
puts 'ShareExtension added'
