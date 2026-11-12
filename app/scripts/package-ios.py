from pathlib import Path
import subprocess
root=Path('src-tauri/gen/apple/build')
apps=list(root.rglob('*.app'))
if not apps:raise SystemExit('No simulator .app was produced; inspect the Tauri/Xcode build logs.')
out=Path('ci-artifacts');out.mkdir(exist_ok=True)
for n,app in enumerate(apps):
 subprocess.run(['ditto','-c','-k','--sequesterRsrc','--keepParent',str(app),str(out/f'Tech-Identifier-iOS-Simulator-{n+1}.zip')],check=True)
