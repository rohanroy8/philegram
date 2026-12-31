import { t } from "./i18n";
import { Show, createSignal, onSettled } from "solid-js";
import type { Attachment, AvatarPhoto, PreviewImage } from "./inbox";
import type { Telegram } from "./telegram";

function createLazyImage(client: Telegram, id: number) {
  const [source, setSource] = createSignal<string>();
  const [failed, setFailed] = createSignal(false);
  let frame: HTMLSpanElement | undefined;

  onSettled(() => {
    let disposed = false;
    let url: string | undefined;
    const observer = new IntersectionObserver((entries) => {
      if (disposed || !entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void client.download({ id }, 4).then((blob) => {
        if (disposed) return;
        url = URL.createObjectURL(blob);
        setSource(url);
      }).catch(() => { if (!disposed) setFailed(true); });
    }, { rootMargin: "160px" });
    if (frame) observer.observe(frame);
    return () => {
      disposed = true;
      observer.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  });

  return { source, failed, fail: () => setFailed(true), ref: (node: HTMLSpanElement) => { frame = node; } };
}

export function Avatar(props: { photo: AvatarPhoto; name: string; client: Telegram }) {
  const initials = () => props.name.trim().split(/\s+/).slice(0, 2)
    .map((word) => [...word][0] ?? "").join("").toUpperCase();
  return <Show when={props.photo.avatarId} keyed fallback={
    <Show when={props.photo.avatar} fallback={initials()}>
      {(preview) => <img src={preview()} alt="" />}
    </Show>
  }>
    {(id) => {
      const { source, failed, fail, ref } = createLazyImage(props.client, id);
      return <span class="avatar-photo" ref={ref}>
        <Show when={!failed() && (source() || props.photo.avatar)} fallback={initials()}>
          {(src) => <img src={src()} alt="" onError={() => { if (source()) fail(); }} />}
        </Show>
      </span>;
    }}
  </Show>;
}

export function InlineImage(props: { image: PreviewImage; client: Telegram; alt: string }) {
  const { source, failed, fail, ref } = createLazyImage(props.client, props.image.id);
  return <span ref={ref} class="inline-image"
    style={{ "aspect-ratio": String(Math.max(0.75, Math.min(2.5, props.image.width / (props.image.height || 1)))) }}>
    <Show when={!failed()} fallback={<span>{t("previewUnavailable")}</span>}>
      <Show when={source() || props.image.placeholder} fallback={<span>{t("loadingImage")}</span>}>
        {(src) => <img src={src()} alt={props.alt} onError={() => { if (source()) fail(); }} />}
      </Show>
    </Show>
  </span>;
}

export function PhotoMessage(props: {
  file: Attachment;
  client: Telegram;
  autoLoad: boolean;
  protected: boolean;
  alt: string;
}) {
  const [open, setOpen] = createSignal(false);
  return <>
    <button type="button" class="photo-open" aria-label={t("openImageName", { name: props.alt })} aria-haspopup="dialog"
      onClick={() => setOpen(true)}>
      <Show when={props.autoLoad && props.file.image} keyed fallback={<span>{t("viewImage")}</span>}>
        {(image) => <InlineImage client={props.client} image={image} alt={props.alt} />}
      </Show>
    </button>
    <Show when={open()}>
      <PhotoViewer file={props.file} client={props.client} protected={props.protected}
        alt={props.alt} close={() => setOpen(false)} />
    </Show>
  </>;
}

function PhotoViewer(props: {
  file: Attachment;
  client: Telegram;
  protected: boolean;
  alt: string;
  close(): void;
}) {
  const [source, setSource] = createSignal<string>();
  const [failed, setFailed] = createSignal(false);
  let dialog: HTMLDialogElement | undefined;
  let disposed = false;
  let url: string | undefined;

  async function load() {
    setFailed(false);
    setSource(undefined);
    if (url) URL.revokeObjectURL(url);
    try {
      const blob = await props.client.download(props.file);
      if (disposed) return;
      url = URL.createObjectURL(blob);
      setSource(url);
    } catch {
      if (!disposed) setFailed(true);
    }
  }

  onSettled(() => {
    dialog?.showModal();
    void load();
    return () => {
      disposed = true;
      dialog?.close();
      if (url) URL.revokeObjectURL(url);
    };
  });

  return <dialog class="photo-viewer" ref={(node) => { dialog = node; }} aria-label={t("imageViewer")}
    onCancel={props.close} onClick={(event) => { if (event.target === event.currentTarget) props.close(); }}>
    <div class="photo-actions">
      <Show when={!props.protected && source()}>
        {(src) => <a href={src()} download={props.file.name}>{t("download")}</a>}
      </Show>
      <button type="button" aria-label={t("closeImage")} onClick={props.close}>
        <span class="icon icon--close" aria-hidden="true" />
      </button>
    </div>
    <Show when={!failed()} fallback={<div role="alert">
      <p>{t("couldnTDisplayThisImage")}</p>
      <button type="button" onClick={() => { void load(); }}>{t("languageRetry")}</button>
    </div>}>
      <Show when={source()} fallback={<span role="status">{t("loadingImage")}</span>}>
        {(src) => <img src={src()} alt={props.alt} onError={() => setFailed(true)}
          onContextMenu={(event) => { if (props.protected) event.preventDefault(); }} />}
      </Show>
    </Show>
  </dialog>;
}

export function AnimationMessage(props: {
  file: Attachment;
  client: Telegram;
  active: boolean;
  autoPlay: boolean;
  showPoster: boolean;
}) {
  const [visible, setVisible] = createSignal(false);
  const [play, setPlay] = createSignal<boolean>();
  let frame: HTMLDivElement | undefined;
  let intersecting = false;

  onSettled(() => {
    const update = () => setVisible(intersecting && document.visibilityState === "visible");
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      update();
    });
    if (frame) observer.observe(frame);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  });

  const wantsPlayback = () => play() ?? props.autoPlay;
  return <div class="message-animation" ref={(element) => { frame = element; }}>
    <Show when={visible() && props.active && wantsPlayback() && props.file.id} keyed fallback={
      <Show when={props.showPoster && props.file.image} keyed>
        {(image) => <InlineImage client={props.client} image={image} alt="" />}
      </Show>
    }>
      {(id) => <AnimationPlayback fileId={id} client={props.client} video={props.file.animation === "video"}
        name={props.file.name} />}
    </Show>
    <button class="text-action" type="button" onClick={() => setPlay(!wantsPlayback())}>
      {wantsPlayback() ? t("stopGif") : t("playGif")}
    </button>
  </div>;
}

function AnimationPlayback(props: { fileId: number; client: Telegram; video: boolean; name: string }) {
  const [source, setSource] = createSignal<string>();
  const [failed, setFailed] = createSignal(false);
  onSettled(() => {
    let disposed = false;
    let url: string | undefined;
    void props.client.download({ id: props.fileId }, 4).then((blob) => {
      if (disposed) return;
      if (props.video && !blob.type) blob = new Blob([blob], { type: "video/mp4" });
      url = URL.createObjectURL(blob);
      setSource(url);
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  });
  return <Show when={!failed()} fallback={<span role="status">{t("gifUnavailable")}</span>}>
    <Show when={source()} fallback={<span role="status">{t("loadingGif")}</span>}>
      {(url) => props.video
        ? <video src={url()} autoplay muted loop playsinline aria-label={props.name} onError={() => setFailed(true)} />
        : <img src={url()} alt={props.name} onError={() => setFailed(true)} />}
    </Show>
  </Show>;
}
