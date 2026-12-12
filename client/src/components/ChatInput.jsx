import { useState } from "react";

export default function ChatInput({
  disabled,
  onGenerateImage,
  onSend,
  onStop,
}) {
  const [content, setContent] = useState("");
  const [files, setFiles] = useState([]);

  function reset(form) {
    setContent("");
    setFiles([]);
    form.reset();
  }

  function submit(event) {
    event.preventDefault();
    const trimmed = content.trim();
    if ((!trimmed && !files.length) || disabled) return;
    onSend(trimmed, files);
    reset(event.currentTarget);
  }

  function generateImage(event) {
    const form = event.currentTarget.form;
    const trimmed = content.trim();
    if (!trimmed || disabled) return;
    onGenerateImage(trimmed, files);
    reset(form);
  }

  function updateFiles(event) {
    setFiles(Array.from(event.target.files || []).slice(0, 3));
  }

  return (
    <form className="chat-input" onSubmit={submit}>
      <label className="sr-only" htmlFor="message">
        Message
      </label>
      <textarea
        id="message"
        value={content}
        disabled={disabled}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Message Nexia AI"
        rows={3}
      />
      <div className="composer-actions">
        <div className="attachment-field">
          <label
            className="icon-button attachment-button"
            htmlFor="attachments"
            title="Attach files"
          >
            +
          </label>
          <input
            id="attachments"
            type="file"
            multiple
            disabled={disabled}
            onChange={updateFiles}
            accept=".txt,.md,.csv,.json,.pdf,.docx,image/*,audio/*,video/*"
          />
          {files.length ? (
            <div className="attachment-preview" aria-live="polite">
              {files.map((file) => (
                <span key={`${file.name}-${file.size}`}>{file.name}</span>
              ))}
            </div>
          ) : null}
        </div>
        {disabled ? (
          <button
            className="button button-secondary send-button"
            type="button"
            onClick={onStop}
          >
            Stop
          </button>
        ) : (
          <div className="composer-submit-actions">
            <button
              className="button button-secondary image-button"
              type="button"
              onClick={generateImage}
              disabled={!content.trim()}
            >
              Image
            </button>
            <button
              className="button button-primary send-button"
              type="submit"
              disabled={!content.trim() && !files.length}
            >
              Send
            </button>
          </div>
        )}
      </div>
    </form>
  );
}
