/**
 * Phần giao diện chép từ @openedu/ui (repo OPEN-LMS, packages/ui/src, ngày 16/12/2026) để app dùng cùng
 * bảng màu "Trời quê", nút nổi khối, thẻ, nút loa đọc đề và âm thanh phản hồi như OPEN-EDU.
 * Giữ nguyên tên và props; khi OPEN-EDU đổi, chép lại cả tệp. Phông: SIL OFL 1.1 (fonts/OFL.txt).
 * Nhập CSS một lần ở gốc app: tokens.css rồi kid.css.
 */
export { speak, stopSpeaking, hasVoice, voicesReady } from './speech';
export { sfx, haptic, unlockAudio, setSoundEnabled, isSoundEnabled } from './sfx';
export { Button } from './components/Button';
export { Card } from './components/Card';
export { SpeakButton } from './components/SpeakButton';
export { ProgressBar, ProgressDots } from './components/Progress';
export { usePrefersReducedMotion } from './hooks';
