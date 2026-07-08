import { useRef, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import Image from "@tiptap/extension-image";
import toast from "react-hot-toast";
import { pmApi } from "../api/pmApi.js";
import {
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered,
  Quote, Image as ImageIcon, Upload
} from "lucide-react";

function TiptapToolbar({ editor }) {
  const fileInputRef = useRef(null);
  if (!editor) return null;

  const btn = (active, onClick, label, IconComponent) => (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`p-1.5 rounded-lg transition-all ${
        active
          ? "bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200/50 dark:ring-indigo-500/20"
          : "text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-slate-200"
      }`}
    >
      <IconComponent className="w-3.5 h-3.5" />
    </button>
  );

  const onHeadingChange = (e) => {
    const val = e.target.value;
    if (val === "paragraph") {
      editor.chain().focus().setParagraph().run();
    } else {
      editor.chain().focus().toggleHeading({ level: parseInt(val) }).run();
    }
  };

  const addImageUrl = () => {
    const url = window.prompt("Enter Image URL:");
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const toastId = toast.loading("Uploading image...");
      try {
        const res = await pmApi.uploadImage(file);
        const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:5000`;
        const fullUrl = res.url.startsWith("http") ? res.url : `${API_URL}${res.url}`;
        editor.chain().focus().setImage({ src: fullUrl }).run();
        toast.success("Uploaded successfully!", { id: toastId });
      } catch (err) {
        toast.error(err.message || "Failed to upload image", { id: toastId });
      }
    }
  };

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 border-b border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] flex-wrap">
      {/* Text Size Selector */}
      <select
        value={
          editor.isActive("heading", { level: 1 }) ? "1" :
          editor.isActive("heading", { level: 2 }) ? "2" :
          editor.isActive("heading", { level: 3 }) ? "3" : "paragraph"
        }
        onChange={onHeadingChange}
        className="px-2 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161b22] text-slate-700 dark:text-slate-300 outline-none cursor-pointer hover:border-slate-300 transition-colors"
      >
        <option value="paragraph">Normal Text</option>
        <option value="1">Heading 1</option>
        <option value="2">Heading 2</option>
        <option value="3">Heading 3</option>
      </select>

      <div className="w-px h-4 bg-slate-200 dark:bg-white/10 mx-0.5" />

      {btn(editor.isActive("bold"),        () => editor.chain().focus().toggleBold().run(),        "Bold",   Bold)}
      {btn(editor.isActive("italic"),      () => editor.chain().focus().toggleItalic().run(),      "Italic", Italic)}
      {btn(editor.isActive("underline"),   () => editor.chain().focus().toggleUnderline().run(),   "Underline", UnderlineIcon)}
      
      <div className="w-px h-4 bg-slate-200 dark:bg-white/10 mx-0.5" />
      
      {btn(editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), "Bullet list", List)}
      {btn(editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), "Ordered list", ListOrdered)}
      {btn(editor.isActive("blockquote"), () => editor.chain().focus().toggleBlockquote().run(),  "Blockquote", Quote)}
      
      <div className="w-px h-4 bg-slate-200 dark:bg-white/10 mx-0.5" />
      
      {btn(false, addImageUrl, "Insert Image URL", ImageIcon)}
      
      {/* Local upload */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        title="Upload Image File"
        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-800 dark:hover:text-slate-200 transition-all border border-transparent hover:border-slate-200 dark:hover:border-white/10 shadow-sm"
      >
        <Upload className="w-3.5 h-3.5" />
        <span>Upload Image</span>
      </button>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleImageUpload}
        accept="image/*"
        className="hidden"
      />
    </div>
  );
}

export default function RichTextEditor({ content, onChange, placeholder = "Add a description…", editable = true, editorRef = null }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Image.configure({
        HTMLAttributes: {
          class: "rounded-xl border border-slate-200 dark:border-white/10 max-w-full my-4"
        }
      }),
      Placeholder.configure({ placeholder })
    ],
    content: content || "",
    editable,
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
  });

  // sync editorRef
  useEffect(() => {
    if (editor && editorRef) {
      editorRef.current = editor;
    }
    return () => {
      if (editorRef) editorRef.current = null;
    };
  }, [editor, editorRef]);


  return (
    <div className={`rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden ${
      editable ? "focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition" : "bg-transparent border-transparent"
    }`}>
      {editable && <TiptapToolbar editor={editor} />}
      <EditorContent
        editor={editor}
        className="prose prose-sm dark:prose-invert max-w-none px-4 py-3 min-h-[100px] outline-none
          [&_.ProseMirror]:outline-none [&_.ProseMirror]:min-h-[80px]
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)]
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-slate-400
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none
          [&_.ProseMirror_p.is-editor-empty:first-child::before]:h-0
          [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-5 [&_.ProseMirror_ul]:my-2
          [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-5 [&_.ProseMirror_ol]:my-2
          [&_.ProseMirror_blockquote]:border-l-4 [&_.ProseMirror_blockquote]:border-slate-300 [&_.ProseMirror_blockquote]:pl-4 [&_.ProseMirror_blockquote]:italic [&_.ProseMirror_blockquote]:my-2
          [&_.ProseMirror_h1]:text-2xl [&_.ProseMirror_h1]:font-bold [&_.ProseMirror_h1]:mt-4 [&_.ProseMirror_h1]:mb-2
          [&_.ProseMirror_h2]:text-xl [&_.ProseMirror_h2]:font-bold [&_.ProseMirror_h2]:mt-3 [&_.ProseMirror_h2]:mb-1.5
          [&_.ProseMirror_h3]:text-lg [&_.ProseMirror_h3]:font-bold [&_.ProseMirror_h3]:mt-2 [&_.ProseMirror_h3]:mb-1
          [&_img]:max-w-full [&_img]:rounded-xl [&_img]:border [&_img]:border-slate-200 [&_img]:dark:border-white/10
          text-sm text-slate-800 dark:text-slate-200"
      />

    </div>
  );
}
