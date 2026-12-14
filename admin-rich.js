(() => {
  const { appendRich, richFragment, safeUrl, uploadFormats, richTypography, richMediaValue, richMediaNode, renderRichMedia } = window.portfolioSite;


  window.createAdminHelpTip = text => {
    const tip = document.createElement("span");
    tip.className = "admin-help-tip";
    tip.tabIndex = 0;
    tip.dataset.help = text;
    tip.setAttribute("role", "img");
    tip.setAttribute("aria-label", text);
    tip.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>';
    tip.addEventListener("keydown", event => {
      if (event.key === "Escape") tip.blur();
    });
    return tip;
  };

  const blockTags = new Set("ADDRESS ARTICLE ASIDE BLOCKQUOTE DD DETAILS DIV DL DT FIGCAPTION FIGURE FOOTER H1 H2 H3 H4 H5 H6 HEADER HR LI MAIN NAV OL P PRE SECTION SUMMARY TABLE TBODY TD TFOOT TH THEAD TR UL".split(" "));
  const whitespaceSensitiveTags = new Set(["PRE", "SCRIPT", "STYLE", "TEXTAREA"]);

  function formatHtml(html) {
    const template = document.createElement("template");
    template.innerHTML = html;
    function formatChildren(parent, depth) {
      const children = [...parent.childNodes].filter(node => node.nodeType !== Node.TEXT_NODE || node.textContent.trim());
      if (children.some(node => node.nodeType !== Node.COMMENT_NODE && !blockTags.has(node.tagName))) return null;
      return children.map(node => `${"  ".repeat(depth)}${formatNode(node, depth)}`).join("\n");
    }
    function formatNode(node, depth) {
      if (node.nodeType === Node.COMMENT_NODE) return `<!--${node.data}-->`;
      if (!node.children.length || whitespaceSensitiveTags.has(node.tagName)) return node.outerHTML;
      const children = formatChildren(node, depth + 1);
      if (!children) return node.outerHTML;
      const shell = node.cloneNode(false).outerHTML;
      const closing = shell.lastIndexOf("</");
      return closing < 0 ? node.outerHTML : `${shell.slice(0, closing)}\n${children}\n${"  ".repeat(depth)}${shell.slice(closing)}`;
    }
    return formatChildren(template.content, 0) ?? html;
  }

  function button(text, onClick) {
    const control = document.createElement("button");
    control.type = "button";
    control.textContent = text;
    if (onClick) control.addEventListener("click", onClick);
    return control;
  }

  class RichMediaBlot extends Quill.import("blots/block/embed") {
    static blotName = "portfolioMedia";
    static tagName = "div";
    static className = "rich-media-embed";

    static create(value) {
      const block = richMediaNode(value);
      block.contentEditable = "false";
      if (value.kind === "video") {
        const tools = document.createElement("div");
        tools.className = "rich-video-tools";
        for (const [action, text] of [["select", "选择视频"], ["remove", "移除视频"]]) {
          const control = button(text);
          control.dataset.videoAction = action;
          if (action === "select") control.setAttribute("aria-pressed", "false");
          tools.append(control);
        }
        block.append(tools);
      }
      renderRichMedia(block, value);
      return block;
    }

    static value(block) {
      return richMediaValue(block.dataset.richMedia, block.dataset.src, block.dataset.title);
    }

    html() {
      const value = RichMediaBlot.value(this.domNode);
      return value ? richMediaNode(value).outerHTML : "";
    }
  }

  Quill.register(RichMediaBlot);
  const { StyleAttributor, Scope } = Quill.import("parchment");
  for (const [format, { property, options, block }] of Object.entries(richTypography)) {
    Quill.register(new StyleAttributor(format, property, {
      scope: block ? Scope.BLOCK : Scope.INLINE,
      whitelist: options.map(option => Array.isArray(option) ? option[0] : option)
    }), true);
  }
  Quill.register(Quill.import("attributors/style/color"), true);
  Quill.import("ui/icons").firstIndent = '<svg viewBox="0 0 18 18" aria-hidden="true"><path class="ql-stroke" d="M8 4h7M8 8h7M3 12h12M3 15h12M3 4l2 2-2 2"/></svg>';

  window.createRichEditor = ({ title, help, html, plain, commit, upload, listVideos, report }) => {
    const wrapper = document.createElement("div");
    wrapper.className = "field wide rich-editor";
    const label = document.createElement("div");
    label.className = "field-caption";
    const name = document.createElement("strong");
    name.textContent = title;
    label.append(name);
    if (help) label.append(window.createAdminHelpTip(help));
    const editor = document.createElement("div");
    const code = document.createElement("textarea");
    code.className = "rich-code";
    code.setAttribute("aria-label", `${title} HTML 代码`);
    code.spellcheck = false;
    code.hidden = true;
    const panel = document.createElement("div");
    panel.className = "rich-editing-panel";
    panel.append(editor);
    wrapper.append(label, panel, code);

    const quill = new Quill(editor, {
      theme: "snow",
      bounds: panel,
      placeholder: "输入正文…",
      formats: ["header", "bold", "italic", "underline", "strike", "list", "blockquote", "code-block", "link", "image",
        "color", ...Object.keys(richTypography), RichMediaBlot.blotName],
      modules: {
        clipboard: {
          matchers: [["p, div, h2, h3, h4, li, blockquote", (node, delta) => {
            // Quill converts CSS indentation to a tab on paste. Keep the paragraph format alone.
            const first = delta.ops[0]?.insert;
            return node.style.textIndent === "2em" && typeof first === "string" && first.startsWith("\t")
              ? delta.slice(1) : delta;
          }]]
        },
        toolbar: {
          container: [[{ header: [2, 3, 4, false] }], ["bold", "italic", "underline", "strike"],
            [{ color: [] }, "firstIndent", { paragraphIndent: "-1" }, { paragraphIndent: "+1" }], [{ list: "ordered" }, { list: "bullet" }],
            ["blockquote", "code-block", "link", "image"], ["clean"]],
          handlers: {
            image: selectImage,
            firstIndent(value) { this.quill.format("firstIndent", value ? "2em" : false, "user"); },
            paragraphIndent(value) {
              const range = this.quill.getSelection();
              if (!range) return;
              const levels = richTypography.paragraphIndent.options;
              const step = Number(value);
              if (step !== 1 && step !== -1) return;
              for (const line of this.quill.getLines(range.index, Math.max(range.length, 1))) {
                const index = this.quill.getIndex(line);
                const level = levels.indexOf(this.quill.getFormat(index, 0).paragraphIndent);
                const next = levels[Math.min(level + step, levels.length - 1)] || false;
                this.quill.formatLine(index, 1, "paragraphIndent", next, "user");
              }
            }
          }
        },
        history: { userOnly: true },
        uploader: { handler: (range, files) => addFiles(files, range.index) }
      }
    });
    quill.root.setAttribute("aria-label", title);
    const toolbar = quill.getModule("toolbar").container;
    const toolbarLabels = { header: "段落与标题", bold: "粗体", italic: "斜体", underline: "下划线", strike: "删除线",
      list: "列表", blockquote: "引用", "code-block": "代码块", link: "链接", image: "上传图片", clean: "清除格式",
      color: "文字颜色", firstIndent: "首行缩进 2 字符" };
    for (const control of toolbar.querySelectorAll("button, .ql-picker-label")) {
      const format = [...control.classList].map(name => name.replace(/^ql-/, "")).find(name => toolbarLabels[name])
        || (control.closest(".ql-header") && "header") || (control.closest(".ql-color") && "color");
      if (format) control.setAttribute("aria-label", format === "list" && control.value === "ordered" ? "编号列表" : toolbarLabels[format]);
    }
    const indentButton = toolbar.querySelector(".ql-firstIndent");
    indentButton.title = toolbarLabels.firstIndent;
    const indentIcons = Quill.import("ui/icons").indent;
    for (const control of toolbar.querySelectorAll(".ql-paragraphIndent")) {
      const label = control.value === "+1" ? "增加段落缩进" : "减少段落缩进";
      control.title = label;
      control.setAttribute("aria-label", label);
      control.innerHTML = indentIcons[control.value];
    }
    const typographyControls = document.createElement("span");
    typographyControls.className = "ql-formats rich-typography-controls";
    const typographySelects = [];
    for (const [format, { label, options }] of Object.entries(richTypography)) {
      if (!label) continue;
      const select = document.createElement("select");
      select.setAttribute("aria-label", label);
      select.title = label;
      select.add(new Option(label, ""));
      select.add(new Option("恢复默认", "default"));
      for (const option of options) {
        const [value, name] = Array.isArray(option) ? option : [option, option];
        select.add(new Option(name, value));
      }
      select.addEventListener("change", () => {
        const value = select.value;
        if (!value) return;
        quill.focus({ preventScroll: true });
        quill.format(format, value === "default" ? false : value, "user");
        updateTypography(quill.getSelection());
      });
      typographySelects.push([format, select]);
      typographyControls.append(select);
    }
    toolbar.children[0].after(typographyControls);
    function updateTypography(range) {
      if (!range) return;
      const formats = quill.getFormat(range);
      for (const [format, select] of typographySelects) {
        select.value = typeof formats[format] === "string" ? formats[format] : "";
      }
    }
    quill.on("editor-change", (type, range) => {
      updateTypography(type === "selection-change" ? range : quill.getSelection());
    });
    const initial = document.createElement("div");
    if (typeof html === "string") initial.append(richFragment(html, { forEditor: true }));
    else appendRich(initial, html, plain);
    quill.clipboard.dangerouslyPasteHTML(initial.innerHTML, "silent");
    quill.history.clear();
    code.value = typeof html === "string" ? html : quill.getSemanticHTML();
    let position = 0;
    let selectedVideo = null;
    quill.on("selection-change", range => {
      if (range) position = range.index;
      if (selectedVideo && range && (!selectedVideo.domNode.isConnected
        || range.index !== quill.getIndex(selectedVideo) || range.length !== 1)) {
        selectedVideo.domNode.querySelector('[data-video-action="select"]').setAttribute("aria-pressed", "false");
        selectedVideo = null;
      }
    });
    quill.root.addEventListener("click", event => {
      const control = event.target.closest("[data-video-action]");
      if (!control) return;
      const blot = Quill.find(control.closest(".rich-media-embed"));
      const index = quill.getIndex(blot);
      if (control.dataset.videoAction === "remove") {
        if (selectedVideo === blot) selectedVideo = null;
        quill.history.cutoff();
        quill.deleteText(index, 1, "user");
        quill.history.cutoff();
        quill.setSelection(index, 0);
      } else {
        quill.setSelection(index, 1, "user");
        selectedVideo?.domNode.querySelector('[data-video-action="select"]').setAttribute("aria-pressed", "false");
        selectedVideo = blot;
        control.setAttribute("aria-pressed", "true");
      }
    });
    quill.on("text-change", () => {
      code.value = quill.getSemanticHTML();
      commit(code.value);
    });

    const controls = document.createElement("div");
    controls.className = "actions rich-toolbar";
    const picker = document.createElement("input");
    picker.type = "file";
    picker.hidden = true;
    picker.multiple = true;
    const imageButton = toolbar.querySelector(".ql-image");
    imageButton.title = toolbarLabels.image;
    let uploadPosition;
    let uploadKind = "image";
    let uploading = false;
    const uploadPreview = document.createElement("img");
    uploadPreview.className = "upload-preview";
    uploadPreview.alt = "待上传图片预览";
    uploadPreview.hidden = true;

    function selectImage() {
      selectFile("image");
    }

    function selectFile(kind, index = quill.getSelection()?.index ?? position) {
      uploadKind = kind;
      picker.accept = uploadFormats[kind];
      uploadPosition = index;
      picker.click();
    }

    function insertImage(source, index = position) {
      const src = safeUrl(source);
      if (!src) {
        report("请输入有效的图片直链或站内图片路径。", true);
        return false;
      }
      const image = document.createElement("img");
      image.setAttribute("src", src);
      image.alt = "";
      insertEmbed("image", src, image, index);
      return true;
    }

    function insertMedia(kind, source, index = position, title = "") {
      const value = richMediaValue(kind, source, title);
      if (!value) {
        report(kind === "pdf" ? "请输入有效的 PDF 文件链接。" : "请输入有效的视频直链或视频页面地址。", true);
        return false;
      }
      insertEmbed(RichMediaBlot.blotName, value, richMediaNode(value), index);
      return true;
    }

    function insertEmbed(format, value, element, index) {
      if (!code.hidden) {
        code.setRangeText(element.outerHTML, code.selectionStart, code.selectionEnd, "end");
        commit(code.value);
        return;
      }
      const point = Math.min(index, quill.getLength() - 1);
      quill.history.cutoff();
      quill.insertEmbed(point, format, value, "user");
      quill.history.cutoff();
      quill.setSelection(point + 1);
    }

    async function addFiles(files, index, kind = "image") {
      if (uploading || !files.length) return;
      uploading = true;
      uploadButtons.forEach(button => { button.disabled = true; });
      try {
        for (const file of files) {
          if (!wrapper.isConnected) break;
          const previewUrl = kind === "image" ? URL.createObjectURL(file) : "";
          if (previewUrl) {
            uploadPreview.src = previewUrl;
            uploadPreview.hidden = false;
          }
          try {
            const src = await upload(file, kind);
            if (!wrapper.isConnected) break;
            const inserted = kind === "image" ? insertImage(src, index) : insertMedia(kind, src, index, file.name);
            if (inserted) index += 1;
          } catch (error) { report(error.message, true); }
          finally {
            if (previewUrl) {
              URL.revokeObjectURL(previewUrl);
              uploadPreview.removeAttribute("src");
              uploadPreview.hidden = true;
            }
          }
        }
      } finally {
        uploading = false;
        uploadButtons.forEach(button => { button.disabled = false; });
      }
    }

    picker.addEventListener("change", () => {
      const files = [...picker.files];
      picker.value = "";
      void addFiles(files, uploadPosition, uploadKind);
    });
    const sourceUpload = button("上传图片", selectImage);
    sourceUpload.hidden = true;
    const pdfUpload = button("上传 PDF", () => selectFile("pdf"));
    const videoInsert = button("插入视频", openVideoPicker);
    videoInsert.className = "rich-video-insert";
    toolbar.append(videoInsert);
    const uploadButtons = [imageButton, sourceUpload, videoInsert, pdfUpload];

    function openVideoPicker() {
      const index = quill.getSelection()?.index ?? position;
      const dialog = document.createElement("dialog");
      dialog.className = "rich-video-picker";
      dialog.setAttribute("aria-label", "插入视频");
      const heading = document.createElement("h2");
      heading.textContent = "插入视频";
      const select = document.createElement("select");
      select.setAttribute("aria-label", "选择已上传视频");
      const videos = listVideos();
      for (const { src, name } of videos) select.add(new Option(name, src));
      if (!videos.length) select.add(new Option("暂无已上传视频", ""));
      select.disabled = !videos.length;
      const fromLibrary = button("插入所选视频", () => {
        const video = videos.find(item => item.src === select.value);
        if (video && insertMedia("video", video.src, index, video.name)) dialog.close();
        quill.focus();
      });
      fromLibrary.disabled = !videos.length;
      const uploadVideo = button("上传本地视频", () => {
        dialog.close();
        selectFile("video", index);
      });
      const url = document.createElement("input");
      url.type = "url";
      url.placeholder = "https://…";
      url.setAttribute("aria-label", "视频链接");
      const fromLink = button("插入链接", () => {
        if (insertMedia("video", url.value, index)) {
          dialog.close();
          quill.focus();
        } else {
          url.setCustomValidity("请输入有效的视频直链或视频页面地址。");
          url.reportValidity();
        }
      });
      url.addEventListener("input", () => url.setCustomValidity(""));
      url.addEventListener("keydown", event => {
        if (event.key === "Enter" && !event.isComposing) {
          event.preventDefault();
          fromLink.click();
        }
      });
      const row = (...controls) => {
        const line = document.createElement("div");
        line.className = "rich-video-picker-row";
        line.append(...controls);
        return line;
      };
      dialog.append(heading, row(uploadVideo), row(select, fromLibrary), row(url, fromLink),
        row(button("关闭", () => dialog.close())));
      dialog.addEventListener("close", () => dialog.remove(), { once: true });
      document.body.append(dialog);
      dialog.showModal();
    }

    const formatCode = button("整理格式", () => {
      const formatted = formatHtml(code.value);
      if (formatted !== code.value) {
        code.value = formatted;
        commit(formatted);
      }
      code.focus();
    });
    formatCode.hidden = true;
    const switchMode = button("HTML 代码", () => {
      code.hidden = !code.hidden;
      panel.hidden = !code.hidden;
      sourceUpload.hidden = formatCode.hidden = code.hidden;
      switchMode.setAttribute("aria-pressed", String(!code.hidden));
      switchMode.textContent = code.hidden ? "HTML 代码" : "返回富文本";
      if (code.hidden) {
        const content = document.createElement("div");
        content.append(richFragment(code.value, { forEditor: true }));
        quill.clipboard.dangerouslyPasteHTML(content.innerHTML, "silent");
        quill.history.clear();
        quill.focus();
      } else {
        code.value = formatHtml(code.value);
        code.focus();
      }
    });
    switchMode.setAttribute("aria-pressed", "false");
    controls.append(sourceUpload, button("图片链接", () => {
      const source = prompt("输入图片直链或站内图片路径");
      if (source?.trim()) insertImage(source, quill.getSelection()?.index ?? position);
    }), pdfUpload, button("PDF 链接", () => {
      const index = quill.getSelection()?.index ?? position;
      const source = prompt("输入 PDF 文件链接");
      if (source?.trim()) insertMedia("pdf", source, index);
    }), switchMode, formatCode);
    code.addEventListener("input", () => commit(code.value));
    label.after(controls);
    wrapper.append(picker, uploadPreview);
    return wrapper;
  };
})();
