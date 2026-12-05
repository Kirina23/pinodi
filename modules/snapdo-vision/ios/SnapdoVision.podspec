# Local Expo module: reads the text on a photo (Apple Vision) and finds dates in it (NSDataDetector).
# On the iPhone only: no network, no keys, nothing leaves the phone.
Pod::Spec.new do |s|
  s.name           = 'SnapdoVision'
  s.version        = '1.0.0'
  s.summary        = 'On-device text and date reading for Pinodi'
  s.description    = 'Reads the text on a photo with VNRecognizeTextRequest and finds dates with NSDataDetector, on the device.'
  s.license        = 'MIT'
  s.author         = 'Snapdo'
  s.homepage       = 'https://github.com/expo/expo'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'Vision'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
