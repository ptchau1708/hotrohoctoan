import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Cùng mức hỗ trợ trình duyệt với OPEN-EDU: Chrome 109 (Windows 7 phòng tin), Safari 14. Bộ quy tắc sai cần BigInt.
export default defineConfig({
  plugins: [react()],
  build: { target: ['chrome109', 'safari14'] },
  server: { host: true },
});
