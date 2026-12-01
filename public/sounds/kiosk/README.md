# Gate kiosk voice clips

The kiosk (`/admin/attendance/kiosk`) plays one clip per scan outcome. Put MP3 files here:

| File | Lao (`lo/`) | English (`en/`) |
|---|---|---|
| `check_in.mp3` | ເຂົ້າໂຮງຮຽນສຳເລັດ | Checked in |
| `check_out.mp3` | ອອກໂຮງຮຽນສຳເລັດ | Checked out |
| `duplicate.mp3` | ສະແກນແລ້ວ | Already scanned |
| `error.mp3` | ສະແກນບໍ່ສຳເລັດ | Scan failed |

Example: `lo/check_in.mp3`. The folder follows the kiosk language (LO / EN).

- Keep each clip short (about 1 second) and trimmed of silence, so the next student is not kept waiting.
- Mono, 64–128 kbps MP3 is plenty; aim for under 30 KB per file.
- A missing file is fine: that outcome falls back to a tone (arriving rises, leaving falls).
