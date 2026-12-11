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

        // Title swap
        var titleEl = document.querySelector("title[data-en-title]");
        if (titleEl) {
            if (!titleEl.dataset.zhTitle) titleEl.dataset.zhTitle = titleEl.textContent;
            titleEl.textContent = lang === "en" ? titleEl.dataset.enTitle : titleEl.dataset.zhTitle;
        }

        // InnerHTML swap
        var nodes = document.querySelectorAll("[data-en]");
        for (var i = 0; i < nodes.length; i++) {
            var el = nodes[i];
            if (typeof el.dataset.zh === "undefined") {
                el.dataset.zh = el.innerHTML;
            }
            el.innerHTML = lang === "en" ? el.dataset.en : el.dataset.zh;
        }

        // Placeholder swap
        var inputs = document.querySelectorAll("[data-en-ph]");
        for (var j = 0; j < inputs.length; j++) {
            var inp = inputs[j];
            if (typeof inp.dataset.zhPh === "undefined") {
                inp.dataset.zhPh = inp.getAttribute("placeholder") || "";
            }
            inp.setAttribute("placeholder", lang === "en" ? inp.dataset.enPh : inp.dataset.zhPh);
        }

        // Value swap for buttons/inputs if needed
        var btns = document.querySelectorAll(".rzx-lang-toggle");
        for (var k = 0; k < btns.length; k++) {
            btns[k].textContent = lang === "en" ? "中文" : "EN";
            btns[k].setAttribute("title", lang === "en" ? "切换为中文" : "Switch to English");
        }

        // Keep internal page links carrying ?lang=en when in English mode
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

    document.addEventListener("DOMContentLoaded", function () {
        // Bind language toggle buttons
        document.addEventListener("click", function (e) {
            var toggle = e.target.closest(".rzx-lang-toggle");
            if (toggle) {
                e.preventDefault();
                var next = currentLang === "zh" ? "en" : "zh";
                applyLanguage(next);
            }
        });

        // Pre-fill quote notes from sessionStorage if synced from CBM calculator
        var syncedNotes = null;
        try { syncedNotes = sessionStorage.getItem("rzx_cbm_manifest"); } catch (e) {}
        var quoteNotes = document.getElementById("rzxQuoteNotes");
        if (syncedNotes && quoteNotes && !quoteNotes.value) {
            quoteNotes.value = syncedNotes;
            try { sessionStorage.removeItem("rzx_cbm_manifest"); } catch (e) {}
        }

        // 2. Inquiry / Quote Form Submission -> Generates clean copyable bilingual manifest
        var forms = document.querySelectorAll(".rzx-inquiry-form");
        forms.forEach(function (form) {
            form.addEventListener("submit", function (e) {
                e.preventDefault();
                var name = (form.querySelector('[name="client_name"]') || {}).value || "-";
                var contact = (form.querySelector('[name="client_contact"]') || {}).value || "-";
                var origin = (form.querySelector('[name="origin_city"]') || {}).value || "山东临沂集货仓 / 青岛港";
                var serviceEl = form.querySelector('[name="service_type"]');
                var service = serviceEl && serviceEl.options ? serviceEl.options[serviceEl.selectedIndex].text : "DDP 双清包税";
                var notes = (form.querySelector('[name="cargo_notes"]') || {}).value || "-";

                var outBox = form.parentElement.querySelector(".rzx-quote-output");
                if (!outBox) return;

                var manifest = currentLang === "en"
                    ? [
                        "=== RUIZHIXIANG (CHINA - JAMAICA) INQUIRY SHEET ===",
                        "Client / Company : " + name,
                        "WeChat/WhatsApp  : " + contact,
                        "Origin / Handover: " + origin,
                        "Service Channel  : " + service,
                        "Destination      : Kingston, Jamaica",
                        "Cargo & Volume   : " + notes
                    ].join("\n")
                    : [
                        "【瑞之象供应链 · 中国—牙买加专线询价单】",
                        "客户 / 公司名称：" + name,
                        "微信 / 电话 / WhatsApp：" + contact,
                        "国内起运 / 交货地：" + origin,
                        "需求服务渠道：" + service,
                        "目的港 / 交付地：牙买加 · 金斯顿 (Kingston)",
                        "货物品名与方数备注：" + notes
                    ].join("\n");

                var pre = outBox.querySelector("pre");
                if (pre) pre.textContent = manifest;
                outBox.classList.remove("d-none");
            });
        });

        // Copy manifest button
        document.addEventListener("click", function (e) {
            var copyBtn = e.target.closest(".rzx-copy-manifest");
            if (!copyBtn) return;
            var box = copyBtn.closest(".rzx-quote-output");
            var pre = box ? box.querySelector("pre") : null;
            if (!pre) return;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(pre.textContent).then(function () {
                    copyBtn.textContent = currentLang === "en" ? "Copied!" : "已复制全文";
                });
            }
        });

        // 3. Cases Filter & Modal Inspection (cases.html)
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

        // 4. Interactive CBM Calculator (quote.html)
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

            var syncBtn = document.getElementById("cbmSyncToFormBtn");
            if (syncBtn) {
                syncBtn.addEventListener("click", function () {
                    var lines = [];
                    cbmBody.querySelectorAll("tr").forEach(function (r, idx) {
                        var nm = r.querySelector(".cbm-name").value;
                        var l = r.querySelector(".cbm-l").value;
                        var w = r.querySelector(".cbm-w").value;
                        var h = r.querySelector(".cbm-h").value;
                        var q = r.querySelector(".cbm-q").value;
                        var kg = r.querySelector(".cbm-kg").value;
                        lines.push((idx + 1) + ". " + nm + " (" + l + "x" + w + "x" + h + "cm × " + q + ", " + kg + "kg/pc)");
                    });
                    var summary = lines.join("; ") + " | Total: " +
                        document.getElementById("cbmTotalVol").textContent + ", " +
                        document.getElementById("cbmTotalWt").textContent + " -> " +
                        document.getElementById("cbmRecBox").textContent;
                    var notesInput = document.getElementById("rzxQuoteNotes");
                    if (notesInput) {
                        notesInput.value = summary;
                        notesInput.scrollIntoView({ behavior: "smooth", block: "center" });
                        notesInput.focus();
                    }
                });
            }

            renderRows(presets.solar_mix);
        }

        // Apply initial language after DOM setup
        var initLang = detectInitialLang();
        if (initLang === "en") {
            applyLanguage("en");
        }
    });
})();
