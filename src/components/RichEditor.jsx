"use client";

import { useEffect, useRef, useState } from "react";
import { Editor } from "@tinymce/tinymce-react";

export default function RichEditor({ value, onChange }) {
  const [mounted, setMounted] = useState(false);
  const editorRef = useRef(null);
  const isUserTyping = useRef(false);
  const lastValueRef = useRef(value);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!editorRef.current || isUserTyping.current) return;
    const current = editorRef.current.getContent();
    if (value !== current && value !== lastValueRef.current) {
      lastValueRef.current = value;
      editorRef.current.setContent(value || "");
    }
  }, [value]);

  if (!mounted) return <div className="p-4 border rounded-lg bg-gray-50 min-h-[400px] animate-pulse flex items-center justify-center"><span className="text-gray-500">Loading editor...</span></div>;

  return (
    <Editor
      apiKey={process.env.NEXT_PUBLIC_TINYMCE_API_KEY}
      initialValue={value || ""}
      onInit={(_, editor) => { editorRef.current = editor; lastValueRef.current = value; }}
      onEditorChange={(content) => {
        isUserTyping.current = true;
        lastValueRef.current = content;
        onChange?.(content);
        window.setTimeout(() => { isUserTyping.current = false; }, 100);
      }}
      init={{
        height: 400,
        menubar: false,
        plugins: ["advlist", "autolink", "lists", "link", "charmap", "preview", "anchor", "searchreplace", "visualblocks", "fullscreen", "table", "help", "wordcount"],
        toolbar: "undo redo | blocks | bold italic underline strikethrough | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | link | removeformat",
        forced_root_block: "p",
        remove_trailing_brs: false,
        paste_as_text: false,
        paste_data_images: false,
        valid_elements: "p,br,h2,h3,h4,strong/b,em/i,u,s,ul,ol,li,blockquote,hr,a[href|title|target|rel],table,thead,tbody,tr,th[colspan|rowspan],td[colspan|rowspan],pre,code",
        invalid_elements: "script,style,iframe,object,embed,form,input,button,svg,math,link,meta,img",
        branding: false,
        promotion: false,
        browser_spellcheck: true,
        contextmenu: false,
      }}
    />
  );
}
