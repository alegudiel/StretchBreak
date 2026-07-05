const { execFileSync } = require('child_process')

// macOS build hosts tag copied files with com.apple.provenance, which breaks
// `codesign --deep` resource sealing ("code has no resources but signature
// indicates they must be present"). Strip it and re-sign ad-hoc so the app
// actually launches instead of being silently killed by the OS at startup.
exports.default = async function afterSign(context) {
  if (context.electronPlatformName !== 'darwin') return

  const appPath = `${context.appOutDir}/${context.packager.appInfo.productFilename}.app`

  execFileSync('xattr', ['-cr', appPath])
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', appPath])
}
