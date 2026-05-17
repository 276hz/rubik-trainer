<div align="center">

```
██████╗ ██╗   ██╗██████╗ ██╗██╗  ██╗██████╗ ██████╗  ██████╗
██╔══██╗██║   ██║██╔══██╗██║██║ ██╔╝██╔══██╗██╔══██╗██╔═══██╗
██████╔╝██║   ██║██████╔╝██║█████╔╝ ██████╔╝██████╔╝██║   ██║
██╔══██╗██║   ██║██╔══██╗██║██╔═██╗ ██╔═══╝ ██╔══██╗██║   ██║
██║  ██║╚██████╔╝██████╔╝██║██║  ██╗██║     ██║  ██║╚██████╔╝
╚═╝  ╚═╝ ╚═════╝ ╚═════╝ ╚═╝╚═╝  ╚═╝╚═╝     ╚═╝  ╚═╝ ╚═════╝
```

**v8 · Speedcuber Trainer Platform**

*Train smarter. Solve faster. Master the cube.*

-----

![Platform](https://img.shields.io/badge/platform-Web%20PWA-00f5c3?style=flat-square)
![Algorithms](https://img.shields.io/badge/algorithms-119-b06cff?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-ffb700?style=flat-square)
![Offline](https://img.shields.io/badge/offline-ready-00d084?style=flat-square)

</div>

-----

## 🇻🇳 Giới Thiệu (Tiếng Việt)

### RubikPRO là gì?

**RubikPRO** là một nền tảng luyện tập Rubik’s Cube chuyên nghiệp, được xây dựng hoàn toàn bằng web — không cần cài đặt, không cần tài khoản, không cần internet (sau lần tải đầu tiên). Được thiết kế cho những người đang học speedcubing nghiêm túc, từ beginner đến advanced.

Giao diện mô phỏng cảm giác của các phần mềm speedcubing hàng đầu thế giới như **CSTimer**, **CubeStation**, **GAN Cube App** — nhưng tập trung hoàn toàn vào **việc học thuộc algorithm**.

-----

### ✨ Tính Năng Chính

#### 🎲 Kho Algorithm

- **119 algorithm** đã được kiểm chứng toán học:
  - **41 F2L** (First Two Layers) — Back Right Slot
  - **57 OLL** (Orientation of Last Layer) — đầy đủ toàn bộ 57 case
  - **21 PLL** (Permutation of Last Layer) — đầy đủ toàn bộ
- Mỗi algorithm đều được smoke-test tự động: *áp dụng inverse → áp dụng alg → phải về trạng thái solved*
- Hiển thị độ khó (1–5 sao), tags, nhóm case, trạng thái kiểm tra

#### 🧊 Khối Rubik 3D

- Renderer canvas 2D với geometry cubie thật (3×3×3 cubie riêng biệt)
- Animation mượt 60fps, có easing cubic in-out
- Ánh sáng động, bóng đổ, gloss highlight, khoảng cách cubie thật
- Kéo để xoay, pinch để zoom, double-tap để reset góc nhìn
- Highlight sticker theo từng move đang thực hiện
- Hiển thị label move ngay trên cube khi play

#### 🎓 4 Chế Độ Luyện Tập

|Chế độ         |Mô tả                                                   |
|---------------|--------------------------------------------------------|
|**Study**      |Xem case + algorithm đầy đủ, play từng bước, tua lại    |
|**Recognition**|Ẩn algorithm, tự nhận dạng case rồi tự đánh giá         |
|**Drill**      |Random case liên tục, bấm Correct/Wrong, theo dõi streak|
|**Effect**     |Xem algorithm từ trạng thái solved để hiểu tác dụng     |

#### 🧠 Spaced Repetition System (SRS)

- 7 cấp độ SRS: từ “ôn mỗi phút” đến “ôn sau 30 ngày”
- Badge hiển thị số card cần ôn hôm nay
- Nút “SRS Next” tự động chọn case đến hạn ôn lâu nhất
- Cấp độ SRS tăng khi Correct, giảm khi Wrong
- Đạt Level 5+ → tự động đánh dấu “Mastered”

#### 🏋️ Drill Mode Thông Minh

- 40% xác suất ưu tiên case yếu (đã sai nhiều lần)
- Theo dõi: Correct / Wrong / Streak / Thời gian session
- Không repeat case vừa làm liên tiếp

#### 📊 Thống Kê Chi Tiết

- Correct / Wrong / Streak per algorithm
- Best time & Average time (moving average)
- Mastery bar (dựa trên SRS level)
- Global stats trên header: tổng alg / đã xem / đã master / yêu thích

#### ⚡ Fingertrick Guide

- Gợi ý ngón tay cho từng move: Push / Pinch / Middle / Ring / Thumb
- Màu sắc phân biệt theo loại: xanh (push), đỏ (pinch), cam (middle), tím (thumb)
- Highlight dòng fingertrick theo move đang play
- Click vào move chip để nhảy đến bước đó

#### ⏱️ Session Timer

- Bấm giờ session luyện tập
- Lưu best và average
- Lịch sử 12 session gần nhất

#### 💾 Lưu Trữ & Offline

- Toàn bộ dữ liệu lưu trong `localStorage` — không có server
- Export/Import tiến độ dưới dạng JSON
- Service Worker PWA: hoạt động hoàn toàn offline sau lần tải đầu
- Cache versioning an toàn, tự xóa cache cũ

#### ⌨️ Phím Tắt (Desktop)

|Phím   |Tác dụng                   |
|-------|---------------------------|
|`Space`|Play / Pause               |
|`← →`  |Bước trước / Bước sau      |
|`↑ ↓`  |Algorithm trước / tiếp theo|
|`R`    |Reset về trạng thái case   |
|`N`    |Random algorithm           |
|`F`    |Mở Focus Mode              |
|`Esc`  |Đóng Focus Mode            |

-----

### 📱 Tương Thích Thiết Bị

|Thiết bị             |Hỗ trợ                               |
|---------------------|-------------------------------------|
|iPhone (Safari)      |✅ Safe area, không zoom, gesture mượt|
|Android (Chrome)     |✅ Touch gesture, 60fps               |
|iPad                 |✅ Layout 2 cột                       |
|Desktop Chrome/Edge  |✅ Keyboard shortcuts, hover states   |
|Desktop Safari       |✅                                    |
|Màn hình nhỏ (360px) |✅ Layout compact                     |
|Màn hình lớn (1920px)|✅ Layout rộng, sidebar cố định       |

-----

### 🚀 Cách Sử Dụng

```
1. Mở file index.html trong trình duyệt
   (không cần build, không cần npm, không cần server)

2. Chọn category: F2L / OLL / PLL

3. Chọn chế độ: Study → Recognition → Drill

4. Luyện đến khi Mastery đạt 100%

5. Dùng SRS Next mỗi ngày để ôn tập thông minh
```

-----

### 🧪 Chạy Tests

```bash
node tests/smoke-test.js
```

Test kiểm tra:

- Identity tests (R⁴ = solved, R R’ = solved, v.v.)
- Tất cả 119 algorithm đều giải đúng (inverse → apply → solved)
- Parser notation (nhóm, commutator, wide moves)

-----

### 🏗️ Kiến Trúc

```
rubikpro-v8/
├── index.html                  # Shell HTML, không có framework
├── sw.js                       # Service Worker, cache v8.0
├── manifest.webmanifest        # PWA manifest
│
├── css/
│   ├── styles.css              # Design system, dark neon theme
│   └── mobile.css              # Responsive breakpoints, safe areas
│
├── js/
│   ├── app.js                  # Bootstrap, mobile quirks, PWA
│   ├── core/
│   │   ├── parser.js           # Notation parser (groups, commutators)
│   │   └── trainer.js          # Toàn bộ trainer logic, SRS, drill
│   ├── cube/
│   │   ├── cube-state.js       # State engine toán học (source of truth)
│   │   └── cube3d.js           # Canvas renderer, animation, gesture
│   ├── ui/
│   │   └── fingertricks.js     # Fingertrick hint system
│   └── data/
│       ├── data.js             # Database algorithm (F2L/OLL/PLL)
│       └── data-patch.js       # OLL/PLL bổ sung, completion patch
│
├── assets/icons/               # PWA icons
└── tests/
    └── smoke-test.js           # Node.js smoke tests
```

**Nguyên tắc thiết kế:**

- Không framework — vanilla JS thuần
- Không build step — mở trực tiếp trong browser
- Không backend — toàn bộ chạy client-side
- Không dependency ngoài — chỉ Google Fonts
- State engine tách biệt hoàn toàn khỏi renderer

-----

## 🇬🇧 Introduction (English)

### What is RubikPRO?

**RubikPRO** is a professional Rubik’s Cube training platform built entirely on the web. No installation, no account, no internet required after the first load. Designed for speedcubers who take their training seriously — from F2L beginners to PLL masters.

The interface draws inspiration from top speedcubing tools like **CSTimer**, **CubeStation**, and **GAN Cube App**, but focuses entirely on **algorithm memorization and recognition training**.

-----

### Feature Overview

#### Algorithm Library

119 mathematically verified algorithms across all three CFOP stages. Every single algorithm is smoke-tested: apply the inverse to a solved cube, then apply the algorithm — the result must be solved. Zero tolerance for incorrect cases.

#### 3D Cube Renderer

Real cubie geometry rendered on HTML5 Canvas with per-sticker lighting, dynamic shading, gap rendering, and smooth 60fps animation with cubic easing. Supports drag rotation, pinch-to-zoom, inertia, and double-tap reset. The visual state is always guaranteed to match the logical state — no desyncs.

#### Training Modes

Four distinct training modes cover the full learning progression: Study (see everything), Recognition (hide the algorithm), Drill (rapid-fire random cases with adaptive weighting), and Effect (see what an algorithm does from solved).

#### Spaced Repetition

A 7-level SRS system schedules reviews from every few minutes to every 30 days. The system automatically promotes or demotes each algorithm based on your performance. Algorithms at Level 5+ are automatically marked as mastered.

#### Cross-Device Excellence

Mobile-first layout that genuinely works on iPhone Safari — with proper safe area support, pinch-zoom prevention, passive/non-passive event handling, `touch-action: none` on the cube canvas, and `user-scalable=no`. Desktop gets keyboard shortcuts, hover states, and a wider two-column workspace.

#### Offline PWA

Service Worker with versioned cache (`rubikpro-v8.0`) ensures the app loads instantly and works fully offline. Old caches from previous versions are automatically purged on activation.

-----

### Quick Start

```bash
# No build required — just open the file
open rubikpro-v8/index.html

# Run tests (Node.js)
node rubikpro-v8/tests/smoke-test.js
```

-----

### Technical Stack

|Layer       |Technology                   |
|------------|-----------------------------|
|UI          |Vanilla JS, HTML5, CSS3      |
|Rendering   |Canvas 2D (no WebGL)         |
|Fonts       |Syne (display) + Azeret Mono |
|Persistence |localStorage                 |
|Offline     |Service Worker PWA           |
|Tests       |Node.js + vm module          |
|Dependencies|**Zero** (no npm, no bundler)|

-----

## 📜 Changelog

### v8 (Current)

- Fixed `play()` move index tracking bug (startIdx + executed)
- Fixed service worker cache version mismatch (v5 → v8)
- Added idle-stop render loop (no wasted RAF when nothing moves)
- Canvas context `alpha: false` for better GPU compositing
- Unified PointerEvent + touch/mouse fallback
- `user-scalable=no` + `touch-action: none` for iOS
- Safe area support on all 4 edges including sidebar
- Weighted drill: 40% bias toward weak cases
- `importProgress()` validation against corrupt data
- `saveProgress()` graceful `QuotaExceededError` handling
- Stats grid 3-column on desktop, 2-column on mobile
- `overscroll-behavior: contain` on scroll containers
- 20 `_dirty` flag checkpoints for selective redraws

### v7

- Physical cubie geometry (gap rendering, body faces)
- Interruption-safe animation with state commit guarantee
- SRS badge and scheduling
- Drill mode with timer
- Export/Import progress

-----

## 👤 Tác Giả & Bản Quyền

```
╔══════════════════════════════════════════════════════╗
║                                                      ║
║        © 2025 Bằng Speedcuber                        ║
║        All rights reserved.                          ║
║                                                      ║
║        "Luyện tập không phải để hoàn hảo —           ║
║         luyện tập để không bao giờ thất bại."        ║
║                                                      ║
╚══════════════════════════════════════════════════════╝
```

**RubikPRO** được xây dựng với niềm đam mê speedcubing và mong muốn tạo ra một công cụ luyện tập thật sự hữu ích cho cộng đồng Rubik Việt Nam.

Cảm ơn bạn đã dành thời gian sử dụng RubikPRO.  
Chúc bạn sub-X và master hết PLL 💚

-----

### 🙏 Lời Cảm Ơn Đặc Biệt

> **Cảm ơn Bằng Speedcuber** —
> người đã đặt viên gạch đầu tiên, là nguồn cảm hứng, và là lý do
> dự án này được tạo ra. Những buổi luyện F2L cắm đầu,
> những lần thất vọng vì miss PLL, những tiến bộ nhỏ từng ngày —
> tất cả đều có trong mỗi dòng code của RubikPRO.

-----

<div align="center">

*Made with ❤️ for the Vietnamese Speedcubing Community*

**Bằng Speedcuber · RubikPRO v8**

</div>
