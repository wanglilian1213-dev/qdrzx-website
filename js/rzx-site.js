(function () {
    "use strict";

    // 1. Bilingual Toggle (Chinese Default <-> English via data-en attributes)
    var STORAGE_KEY = "rzx_lang_v2";
    function detectInitialLang() {
        var params = new URLSearchParams(window.location.search);
        var q = params.get("lang");
        if (q === "en" || q === "zh") {
            try { localStorage.setItem(STORAGE_KEY, q); } catch (e) {}
            return q;
        }
        try {
            var saved = localStorage.getItem(STORAGE_KEY);
            if (saved === "en" || saved === "zh") return saved;
        } catch (e) {}
        return "zh";
    }

    var currentLang = "zh";

    function applyLanguage(lang) {
        currentLang = lang;
        document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
        try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}

        var titleEl = document.querySelector("title[data-en-title]");
        if (titleEl) {
            if (!titleEl.dataset.zhTitle) titleEl.dataset.zhTitle = titleEl.textContent;
            titleEl.textContent = lang === "en" ? titleEl.dataset.enTitle : titleEl.dataset.zhTitle;
        }

        var nodes = document.querySelectorAll("[data-en]");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (typeof el.dataset.zh === "undefined") {
                el.dataset.zh = el.innerHTML;
            }
            el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.zh;
        }

        var btns = document.querySelectorAll(".rzx-lang-toggle");
        for (var k = 0; k < btns.length; k++) {
            btns[k].textContent = lang === "en" ? "中文" : "EN";
            btns[k].setAttribute("title", lang === "en" ? "切换为中文" : "Switch to English");
        }

        var links = document.querySelectorAll('a[href$=".html"], a[href*=".html?"], a[href*=".html#"]');
        for (var m = 0; m < links.length; m++) {
            var a = links[m];
            var raw = a.getAttribute("href");
            if (!raw || raw.indexOf("http") === 0) continue;
            var hashSplit = raw.split("#");
            var pathPart = hashSplit[0].split("?")[0];
            var hashPart = hashSplit[1] ? "#" + hashSplit[1] : "";
            a.setAttribute("href", pathPart + (lang === "en" ? "?lang=en" : "") + hashPart);
        }

        if (typeof window.rzxRecalculateCbm === "function") {
            window.rzxRecalculateCbm();
        }
    }

    function copyTextWithFeedback(text, btn, okZh, okEn) {
        var orig = btn.innerHTML;
        var doneMsg = currentLang === "en" ? okEn : okZh;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                btn.textContent = doneMsg;
                setTimeout(function () { btn.innerHTML = orig; }, 2400);
            });
        }
    }

    document.addEventListener("DOMContentLoaded", function () {
        document.addEventListener("click", function (e) {
            var toggle = e.target.closest(".rzx-lang-toggle");
            if (toggle) {
                e.preventDefault();
                applyLanguage(currentLang === "zh" ? "en" : "zh");
                return;
            }

            // One-click copy Linyi warehouse receiving info
            var copyWhBtn = e.target.closest(".rzx-copy-warehouse");
            if (copyWhBtn) {
                e.preventDefault();
                var whText = currentLang === "en"
                    ? "Ruizhixiang Linyi Consolidation Warehouse: C10-105, China Flower & Wood Expo City, Luozhuang District, Linyi, Shandong | Warehouse Tel: 18254982678 | HQ Tel: 18561967618 | Email: Edward.wan@qdrzx.com"
                    : "【瑞之象国内临沂集货仓收货信息】\n仓库地址：山东省临沂市罗庄区中国花木博览城C10-105\n仓库电话：18254982678\n总部业务电话：18561967618\n业务邮箱：Edward.wan@qdrzx.com";
                copyTextWithFeedback(whText, copyWhBtn, "已复制临沂仓收货信息", "Copied Warehouse Info!");
                return;
            }
        });

        // 2. Cases Filter & Modal Inspection (cases.html & index.html)
        var filterBtns = document.querySelectorAll(".case-filter-btn");
        if (filterBtns.length > 0) {
            filterBtns.forEach(function (btn) {
                btn.addEventListener("click", function () {
                    filterBtns.forEach(function (b) { b.classList.remove("active"); });
                    btn.classList.add("active");
                    var cat = btn.getAttribute("data-filter");
                    var items = document.querySelectorAll(".rzx-case-col");
                    items.forEach(function (col) {
                        if (cat === "all" || col.getAttribute("data-cat") === cat) {
                            col.classList.remove("d-none");
                        } else {
                            col.classList.add("d-none");
                        }
                    });
                });
            });
        }

        document.addEventListener("click", function (e) {
            var trigger = e.target.closest(".rzx-open-case");
            if (!trigger) return;
            e.preventDefault();
            var card = trigger.closest(".service-item");
            var fullSrc = trigger.getAttribute("data-full-img");
            var title = trigger.getAttribute(currentLang === "en" ? "data-title-en" : "data-title-zh")
                || (card && card.querySelector("h4") ? card.querySelector("h4").textContent : "");
            var desc = trigger.getAttribute(currentLang === "en" ? "data-desc-en" : "data-desc-zh")
                || (card && card.querySelector("p") ? card.querySelector("p").textContent : "");
            var spec = trigger.getAttribute(currentLang === "en" ? "data-spec-en" : "data-spec-zh") || "";

            var modalEl = document.getElementById("rzxCaseModal");
            if (!modalEl) return;
            document.getElementById("rzxModalImg").setAttribute("src", fullSrc);
            document.getElementById("rzxModalTitle").textContent = title;
            document.getElementById("rzxModalDesc").textContent = desc;
            document.getElementById("rzxModalSpec").textContent = spec;
            var modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
            modal.show();
        });

        // 3. Pure-Frontend CBM Calculator (quote.html — zero backend storage)
        var cbmBody = document.getElementById("cbmTableBody");
        if (cbmBody) {
            var presets = {
                solar_mix: [
                    { zh: "隆基光伏组件（四立柱木架托盘）", en: "LONGi Solar PV Pallets (4-Post Crate)", l: 232, w: 115, h: 128, q: 14, kg: 1160 },
                    { zh: "镀锌光伏支架 C 型钢轨（柜底压重）", en: "Galvanized Solar C-Steel Rails (Base)", l: 410, w: 45, h: 32, q: 10, kg: 780 },
                    { zh: "中德 PVC 工程穿线管束（柜顶填缝）", en: "PVC Conduit Pipe Bundles (Top Void)", l: 400, w: 36, h: 36, q: 26, kg: 38 }
                ],
                dg_bess: [
                    { zh: "UN3480 储能锂电池危包钢扣木箱", en: "UN3480 Lithium BESS UN Wood Crates", l: 120, w: 100, h: 115, q: 14, kg: 820 },
                    { zh: "工商业混合逆变器防潮封闭木箱", en: "Hybrid Solar Inverter Sealed Crates", l: 110, w: 85, h: 135, q: 6, kg: 310 }
                ],
                wheels_40hq: [
                    { zh: "22.5×11.75 商用车锻造铝轮毂纸箱", en: "22.5x11.75 Forged Truck Wheel Cartons", l: 61, w: 61, h: 36, q: 480, kg: 28 }
                ],
                lcl_hardware: [
                    { zh: "临沂多厂五金卫浴及日用百货拼箱", en: "Multi-Vendor Hardware & Goods LCL", l: 110, w: 100, h: 120, q: 6, kg: 260 }
                ]
            };

            function renderRows(items) {
                cbmBody.innerHTML = "";
                items.forEach(function (it) {
                    addRow(currentLang === "en" ? it.en : it.zh, it.l, it.w, it.h, it.q, it.kg);
                });
                recalc();
            }

            function addRow(name, l, w, h, q, kg) {
                var tr = document.createElement("tr");
                tr.innerHTML =
                    '<td><input type="text" class="form-control form-control-sm border-0 bg-white cbm-name" value="' + name + '"></td>' +
                    '<td><input type="number" min="1" class="form-control form-control-sm border-0 bg-white cbm-l" value="' + l + '"></td>' +
                    '<td><input type="number" min="1" class="form-control form-control-sm border-0 bg-white cbm-w" value="' + w + '"></td>' +
                    '<td><input type="number" min="1" class="form-control form-control-sm border-0 bg-white cbm-h" value="' + h + '"></td>' +
                    '<td><input type="number" min="1" class="form-control form-control-sm border-0 bg-white cbm-q" value="' + q + '"></td>' +
                    '<td><input type="number" min="1" class="form-control form-control-sm border-0 bg-white cbm-kg" value="' + kg + '"></td>' +
                    '<td class="text-center"><button type="button" class="btn btn-sm btn-outline-secondary cbm-del">&times;</button></td>';
                cbmBody.appendChild(tr);
            }

            function recalc() {
                var rows = cbmBody.querySelectorAll("tr");
                var totalCbm = 0;
                var totalKg = 0;
                rows.forEach(function (r) {
                    var l = parseFloat(r.querySelector(".cbm-l").value) || 0;
                    var w = parseFloat(r.querySelector(".cbm-w").value) || 0;
                    var h = parseFloat(r.querySelector(".cbm-h").value) || 0;
                    var q = parseFloat(r.querySelector(".cbm-q").value) || 0;
                    var kg = parseFloat(r.querySelector(".cbm-kg").value) || 0;
                    totalCbm += (l * w * h / 1000000) * q;
                    totalKg += kg * q;
                });

                document.getElementById("cbmTotalVol").textContent = totalCbm.toFixed(2) + " m³";
                document.getElementById("cbmTotalWt").textContent = Math.round(totalKg).toLocaleString() + " kg";

                var rec = "";
                if (totalCbm <= 15 && totalKg <= 8000) {
                    rec = currentLang === "en" ? "Linyi Hub LCL Consolidation (DDP)" : "山东临沂仓散货拼箱（LCL 双清包税）";
                } else if (totalCbm <= 28 && totalKg <= 22000) {
                    rec = currentLang === "en" ? "1 × 20GP Standard Container" : "1 × 20GP 普柜整柜（建议容积 28 m³）";
                } else if (totalCbm <= 58 && totalKg <= 26000) {
                    rec = currentLang === "en" ? "1 × 40GP Container" : "1 × 40GP 平柜整柜（建议容积 58 m³）";
                } else if (totalCbm <= 68 && totalKg <= 26800) {
                    rec = currentLang === "en" ? "1 × 40HQ High-Cube (Recommended)" : "1 × 40HQ 高柜整柜（中牙主力箱型 · 68 m³）";
                } else {
                    var cnt = Math.ceil(Math.max(totalCbm / 68, totalKg / 26500));
                    rec = currentLang === "en" ? (cnt + " × 40HQ High-Cube Multi-Box Plan") : (cnt + " × 40HQ 高柜分柜配载方案");
                }
                document.getElementById("cbmRecBox").textContent = rec;

                var p20 = Math.min(999, Math.round((totalCbm / 28) * 100));
                var p40 = Math.min(999, Math.round((totalCbm / 58) * 100));
                var p40hq = Math.min(999, Math.round((totalCbm / 68) * 100));
                document.getElementById("bar20gp").style.width = Math.min(100, p20) + "%";
                document.getElementById("txt20gp").textContent = p20 + "%";
                document.getElementById("bar40gp").style.width = Math.min(100, p40) + "%";
                document.getElementById("txt40gp").textContent = p40 + "%";
                document.getElementById("bar40hq").style.width = Math.min(100, p40hq) + "%";
                document.getElementById("txt40hq").textContent = p40hq + "%";
            }

            window.rzxRecalculateCbm = recalc;

            cbmBody.addEventListener("input", recalc);
            cbmBody.addEventListener("click", function (e) {
                if (e.target.closest(".cbm-del") && cbmBody.querySelectorAll("tr").length > 1) {
                    e.target.closest("tr").remove();
                    recalc();
                }
            });

            var addBtn = document.getElementById("cbmAddRowBtn");
            if (addBtn) {
                addBtn.addEventListener("click", function () {
                    addRow(currentLang === "en" ? "Additional Cargo Item" : "新增出口货物", 120, 100, 110, 4, 220);
                    recalc();
                });
            }

            document.querySelectorAll("[data-cbm-preset]").forEach(function (pBtn) {
                pBtn.addEventListener("click", function () {
                    var key = pBtn.getAttribute("data-cbm-preset");
                    if (presets[key]) renderRows(presets[key]);
                });
            });

            var copyCbmBtn = document.getElementById("cbmCopyResultBtn");
            if (copyCbmBtn) {
                copyCbmBtn.addEventListener("click", function () {
                    var lines = [];
                    cbmBody.querySelectorAll("tr").forEach(function (r, idx) {
                        var nm = r.querySelector(".cbm-name").value;
                        var l = r.querySelector(".cbm-l").value;
                        var w = r.querySelector(".cbm-w").value;
                        var h = r.querySelector(".cbm-h").value;
                        var q = r.querySelector(".cbm-q").value;
                        var kg = r.querySelector(".cbm-kg").value;
                        lines.push((idx + 1) + ". " + nm + " (" + l + "×" + w + "×" + h + "cm × " + q + ", " + kg + "kg/pc)");
                    });
                    var summary = (currentLang === "en" ? "[China-Jamaica Cargo CBM Summary]\n" : "【中国—牙买加出运货物配柜测算清单】\n") +
                        lines.join("\n") + "\n" +
                        (currentLang === "en" ? "Total: " : "合计：") +
                        document.getElementById("cbmTotalVol").textContent + " / " +
                        document.getElementById("cbmTotalWt").textContent + " -> " +
                        document.getElementById("cbmRecBox").textContent;
                    copyTextWithFeedback(summary, copyCbmBtn, "已复制配柜清单（可直接发给业务员）", "Copied Cargo CBM List!");
                });
            }

            renderRows(presets.solar_mix);
        }

        var initLang = detectInitialLang();
        if (initLang === "en") {
            applyLanguage("en");
        }
    });
})();
