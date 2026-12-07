'use strict';
const fs = require('fs');
const path = require('path');
const ResEdit = require('resedit');

// electron-builder afterPack: replace the app exe icon with 基米 avatar.
// We keep signAndEditExecutable=false so electron-builder does not try to
// extract winCodeSign (which needs symlink privileges on Windows).
module.exports = async function afterPack(context) {
  const exePath = path.join(context.appOutDir, '基战王.exe');
  if (!fs.existsSync(exePath)) return;
  const icoPath = path.join(__dirname, 'icon.ico');
  if (!fs.existsSync(icoPath)) return;

  const exe = ResEdit.NtExecutable.from(fs.readFileSync(exePath), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(exe);
  const iconFile = ResEdit.Data.IconFile.from(fs.readFileSync(icoPath));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const icons = iconFile.icons.map((item) => item.data);
  if (groups.length) {
    for (const g of groups) {
      ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, icons);
    }
  } else {
    ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, 101, 1033, icons);
  }
  res.outputResource(exe);
  fs.writeFileSync(exePath, Buffer.from(exe.generate()));
};
