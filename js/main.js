pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.worker.min.js";

document
    .getElementById("upload-pdf")
    .addEventListener("change", function (event) {
        const file = event.target.files[0];
        if (file) {
            // ลบรูปภาพเก่าออกก่อน
            document.getElementById("pdf-display").innerHTML = "";

            const fileReader = new FileReader();
            fileReader.onload = function () {
                const typedarray = new Uint8Array(this.result);
                renderPDF(typedarray);
            };
            fileReader.readAsArrayBuffer(file);
        }
    });

let imagesLoaded = 0;
let totalImages = 0;

function renderPDF(data) {
    pdfjsLib.getDocument(data).promise.then(function (pdf) {
        totalImages = pdf.numPages;
        let currentPage = 1;

        createNewContainer(); // สร้าง container เริ่มต้น

        function renderNextPage() {
            if (currentPage > totalImages) return; // หยุดถ้าไม่มีหน้าเหลือให้เรนเดอร์

            pdf.getPage(currentPage).then(function (page) {
                renderPage(page, currentPage).then(() => {
                    imagesLoaded++;
                    currentPage++;

                    // อัปเดตปุ่ม Print
                    if (imagesLoaded === totalImages) {
                        document.getElementById("print-btn").disabled = false; // เปิดใช้งานปุ่ม Print
                    }

                    renderNextPage(); // เรียกฟังก์ชันอีกครั้งเพื่อเรนเดอร์หน้าถัดไป
                });
            });
        }

        renderNextPage(); // เริ่มเรนเดอร์ชุดแรก
    });
}

function renderPage(page, pageNumber) {
    const viewport = page.getViewport({ scale: 1 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const renderContext = {
        canvasContext: context,
        viewport: viewport,
    };

    return page.render(renderContext).promise.then(function () {
        const img = document.createElement("img");
        img.src = canvas.toDataURL();
        img.classList.add("pdf-page");

        // เพิ่มภาพลงใน container ล่าสุด
        if (canvas.width > 0 && canvas.height > 0) {
            document
                .querySelector(".pdf-container:last-child")
                .appendChild(img);
        }
    });
}

function createNewContainer() {
    const container = document.createElement("div");
    container.classList.add("pdf-container");
    document.getElementById("pdf-display").appendChild(container);
}

document
    .getElementById("print-btn")
    .addEventListener("click", function () {
        if (imagesLoaded === totalImages) {
            document.getElementById("upload-pdf").style.display = "none";
            document.getElementById("print-btn").style.display = "none";

            const containers = document.querySelectorAll(".pdf-container");
            containers.forEach((container) => {
                if (container.children.length === 0) {
                    container.remove();
                }
            });

            window.print();

            document.getElementById("upload-pdf").style.display = "";
            document.getElementById("print-btn").style.display = "";
        } else {
            alert("กรุณารอให้รูปภาพทั้งหมดโหลดเสร็จก่อน!");
        }
    });