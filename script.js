// Các thư viện GSAP và Lenis được nạp qua CDN trong index.html nên có thể sử dụng trực tiếp.

// Đăng ký Plugin ScrollTrigger với GSAP để kích hoạt các tính năng hiệu ứng dựa trên cuộn trang
gsap.registerPlugin(ScrollTrigger);

// Khởi tạo Lenis để tạo hiệu ứng cuộn mượt (Smooth Scrolling)
const lenis = new Lenis();

// Khi trang cuộn (on scroll), yêu cầu ScrollTrigger cập nhật lại trạng thái các hiệu ứng
lenis.on('scroll', ScrollTrigger.update);

// Đồng bộ hóa khung hình (RAF) của Lenis với trình xử lý thời gian (ticker) của GSAP
gsap.ticker.add((time) => {
  // Gọi hàm requestAnimationFrame của Lenis mỗi khi GSAP vẽ một khung hình mới (tính bằng mili giây)
  lenis.raf(time * 1000);
});

// Vô hiệu hóa tính năng làm mượt trễ (lag smoothing) để đảm bảo đồng bộ hoàn hảo giữa Lenis và GSAP
gsap.ticker.lagSmoothing(0);

// Định nghĩa cấu hình thông số cho hiệu ứng sóng và cắt ảnh (Clip)
const CONFIG = {
  waves: {
    // base: Sóng nền (biên độ nhỏ, tần số thấp)
    base: { amp: 0.1, freq: 1.0, speed: 1.0, phase: 5.0 },
    // flow: Sóng chính (tạo cảm giác dòng chảy xô lệch)
    flow: { amp: 0.15, freq: 5.0, speed: 5.0, phase: 10.0 },
    // detail: Sóng chi tiết (tạo các rung động nhỏ hơn)
    detail: { amp: 0.025, freq: 5.0, speed: 1.5, phase: 2.5 }
  },
  clipMax: 20, // Phần trăm cắt ảnh tối đa (20% mỗi bên)
  clipPower: 2 // Hàm mũ để điều khiển độ "đậm" của hiệu ứng cắt theo vị trí cuộn
};

const TOTAL_IMAGES = 12; // Tổng số ảnh muốn tạo tự động
const IMAGE_BASE_HEIGHT = 375; // Chiều cao cơ bản của mỗi ảnh
const ASPECT_RATIOS = ["3/2", "4/3", "5/4", "7/5"]; // Danh sách các tỷ lệ khung hình khác nhau để tạo sự đa dạng

// Lấy container chứa danh sách ảnh từ DOM
const spotlightImagesContainer = document.querySelector('.spotlight-images');

// Vòng lặp tự động tạo ra 12 phần tử ảnh
for (let i = 0; i < TOTAL_IMAGES; i++) {
  // Tạo một thẻ div bọc ngoài mỗi hình ảnh
  const imageItem = document.createElement("div");
  imageItem.classList.add("spotlight-image");

  // Chọn tỷ lệ khung hình xoay vòng từ danh sách ASPECT_RATIOS
  const imageAspectRatio = ASPECT_RATIOS[i % ASPECT_RATIOS.length];
  imageItem.style.aspectRatio = imageAspectRatio;

  // Tính toán giảm kích thước cho các ảnh ở 25% danh sách cuối để tạo hiệu ứng thu nhỏ dần
  const shrinkStartIndex = Math.floor(TOTAL_IMAGES * 0.75); // Vị trí bắt đầu thu nhỏ
  const shrinkFactor = i >= shrinkStartIndex ? (i - shrinkStartIndex + 1) / (TOTAL_IMAGES - shrinkStartIndex) : 0;

  // Áp dụng chiều cao đã tính toán (giảm tối đa 50% so với chiều cao gốc)
  const imageHeight = IMAGE_BASE_HEIGHT * (1 - shrinkFactor * 0.5);
  imageItem.style.height = `${Math.round(imageHeight)}px`;

  // Tạo thẻ img và gán nguồn ảnh cục bộ (img/1.jpg, img/2.jpg, ...)
  const img = document.createElement("img");
  img.src = `img/${i + 1}.jpg`;

  // Thêm thẻ img vào div bọc, rồi thêm div bọc vào container chính
  imageItem.appendChild(img);
  spotlightImagesContainer.appendChild(imageItem);
}

// Chuyển danh sách các phần tử ảnh thành một mảng để GSAP dễ xử lý
const imageItems = gsap.utils.toArray('.spotlight-image');

// Hàm cập nhật lại kích thước ảnh khi người dùng thay đổi kích cỡ trình duyệt (Resize)
function updateImageSizes() {
  // Tính toán tỷ lệ dựa trên chiều rộng màn hình (mặc định so với 750px)
  const sizeFactor = Math.min(window.innerWidth / 750, 1);
  imageItems.forEach((imageItem, index) => {
    const shrinkStartIndex = Math.floor(TOTAL_IMAGES * 0.75);
    const shrinkFactor = index >= shrinkStartIndex ? (index - shrinkStartIndex + 1) / (TOTAL_IMAGES - shrinkStartIndex) : 0;
    const imageHeight = IMAGE_BASE_HEIGHT * sizeFactor * (1 - shrinkFactor * 0.5);
    imageItem.style.height = `${Math.round(imageHeight)}px`;
  });
}

// Gọi hàm cập nhật kích thước ngay lần đầu tải trang
updateImageSizes();

// Thiết lập hiệu ứng ScrollTrigger cho từng ảnh riêng lẻ
imageItems.forEach((imageItem, index) => {
  // Chuẩn hóa vị trí của ảnh trong danh sách từ 0 đến 1
  const normalizedIndex = index / (TOTAL_IMAGES - 1);

  // Tạo ScrollTrigger cho mỗi hình ảnh
  ScrollTrigger.create({
    trigger: imageItem, // Phần tử kích hoạt hiệu ứng
    start: "top bottom", // Bắt đầu khi đỉnh ảnh chạm đáy trình duyệt
    end: "bottom top", // Kết thúc khi đáy ảnh rời khỏi đỉnh trình duyệt
    onUpdate: (self) => { // Hàm chạy liên tục khi đang cuộn qua ảnh
      const progress = self.progress; // Tiến trình cuộn (0 đến 1)
      const { base, flow, detail } = CONFIG.waves; // Lấy các thông số sóng từ CONFIG
      const vw = window.innerWidth; // Chiều rộng viewport hiện tại

      // Tính toán 3 lớp sóng bằng hàm Sin dựa trên: vị trí ảnh, tiến trình cuộn, tốc độ và pha
      // Sóng 1: Sóng nền ổn định
      const baseWave = Math.sin(normalizedIndex * base.freq + (1 - progress) * base.speed + base.phase);
      // Sóng 2: Dịch chuyển dòng chảy chính
      const flowWave = 0.5 + Math.sin(normalizedIndex * flow.freq + progress * flow.speed + flow.phase);
      // Sóng 3: Các chi tiết rung động nhỏ
      const detailWave = Math.sin(normalizedIndex * detail.freq + progress * detail.speed + detail.phase);

      // Tổng hợp các lớp sóng để tính giá trị tịnh tiến (translateX) cho ảnh theo chiều ngang
      // Công thức: (Căn giữa) - (Góc lề) + (Tổng hợp biên độ 3 lớp sóng)
      const translateX = (vw - imageItem.offsetWidth) / 2 - vw * 0.1 +
        baseWave * vw * base.amp +
        flowWave * vw * flow.amp +
        detailWave * vw * detail.amp;

      // Tính toán độ lệch so với tâm (vị trí giữa màn hình là 0, 2 đầu là 1)
      const centerOffset = Math.abs(progress - 0.5) * 2;
      // Áp dụng hàm mũ để tạo hiệu ứng cắt "cong" hơn ở 2 đầu
      const clipAmount = Math.pow(centerOffset, CONFIG.clipPower) * CONFIG.clipMax;

      // Áp dụng các biến đổi trực tiếp vào Style của phần tử
      // translateX: Làm ảnh chuyển động uốn lượn như sóng khi cuộn
      imageItem.style.transform = `translateX(${translateX}px)`;
      // clip-path: Cắt bớt hai bên ảnh khi nó ở xa trung tâm màn hình
      imageItem.style.clipPath = `inset(0 ${clipAmount}% 0 ${clipAmount}%)`;
    }
  });
});

// Lắng nghe sự kiện Resize cửa sổ để tính toán lại các điểm kích hoạt
window.addEventListener("resize", () => {
  updateImageSizes(); // Cập nhật lại chiều cao ảnh
  ScrollTrigger.refresh(); // Làm mới lại các vị trí của ScrollTrigger
});
