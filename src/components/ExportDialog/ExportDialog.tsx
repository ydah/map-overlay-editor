import { useEffect, useState } from 'react';
import { exportPng, renderNodeToPng } from '../../utils/exportPng';

type ExportDialogProps = {
  open: boolean;
  exportNode: HTMLElement | null;
  backgroundColor: string;
  onClose: () => void;
  onExportJson: () => void;
};

export const ExportDialog = ({
  open,
  exportNode,
  backgroundColor,
  onClose,
  onExportJson,
}: ExportDialogProps) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pixelRatio, setPixelRatio] = useState<1 | 2>(1);
  const [error, setError] = useState<string | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  useEffect(() => {
    if (!open || !exportNode) {
      return;
    }

    let isMounted = true;

    const renderPreview = async () => {
      try {
        setIsRendering(true);
        setError(null);
        const dataUrl = await renderNodeToPng({
          node: exportNode,
          pixelRatio: 1,
          backgroundColor,
        });

        if (isMounted) {
          setPreviewUrl(dataUrl);
        }
      } catch (previewError) {
        if (isMounted) {
          setError(previewError instanceof Error ? previewError.message : 'プレビュー生成に失敗しました。');
        }
      } finally {
        if (isMounted) {
          setIsRendering(false);
        }
      }
    };

    void renderPreview();

    return () => {
      isMounted = false;
    };
  }, [backgroundColor, exportNode, open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="panel-glass panel-strong w-full max-w-5xl rounded-[2rem] p-5"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-[color:var(--app-text-muted)]">Export</p>
            <h2 className="text-2xl font-semibold text-[color:var(--app-text)]">書き出し</h2>
          </div>
          <button
            className="rounded-full border border-[color:var(--app-border)] px-3 py-1 text-sm font-medium"
            onClick={onClose}
            type="button"
          >
            閉じる
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr),20rem]">
          <div className="rounded-[1.5rem] border border-[color:var(--app-border)] bg-black/10 p-3">
            {isRendering ? (
              <div className="flex min-h-[320px] items-center justify-center text-sm text-[color:var(--app-text-muted)]">
                プレビューを生成しています…
              </div>
            ) : previewUrl ? (
              <img
                alt="PNG preview"
                className="max-h-[65vh] w-full rounded-[1rem] object-contain"
                src={previewUrl}
              />
            ) : (
              <div className="flex min-h-[320px] items-center justify-center text-sm text-[color:var(--app-text-muted)]">
                {error ?? 'プレビューを表示できません。'}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <section className="space-y-3 rounded-[1.5rem] border border-[color:var(--app-border)] bg-white/60 p-4 dark:bg-slate-950/30">
              <h3 className="text-sm font-semibold text-[color:var(--app-text)]">PNG</h3>
              <label className="flex items-center justify-between rounded-2xl border border-[color:var(--app-border)] px-3 py-2">
                <span>1x 解像度</span>
                <input
                  checked={pixelRatio === 1}
                  name="pixelRatio"
                  onChange={() => setPixelRatio(1)}
                  type="radio"
                />
              </label>
              <label className="flex items-center justify-between rounded-2xl border border-[color:var(--app-border)] px-3 py-2">
                <span>2x 解像度</span>
                <input
                  checked={pixelRatio === 2}
                  name="pixelRatio"
                  onChange={() => setPixelRatio(2)}
                  type="radio"
                />
              </label>
              <button
                className="w-full rounded-2xl border border-transparent bg-[var(--app-accent)] px-3 py-3 text-sm font-semibold text-white"
                onClick={async () => {
                  if (!exportNode) {
                    return;
                  }

                  try {
                    setError(null);
                    await exportPng({
                      node: exportNode,
                      pixelRatio,
                      backgroundColor,
                    });
                  } catch (exportError) {
                    setError(exportError instanceof Error ? exportError.message : 'PNG の書き出しに失敗しました。');
                  }
                }}
                type="button"
              >
                PNG をダウンロード
              </button>
            </section>

            <section className="space-y-3 rounded-[1.5rem] border border-[color:var(--app-border)] bg-white/60 p-4 dark:bg-slate-950/30">
              <h3 className="text-sm font-semibold text-[color:var(--app-text)]">JSON</h3>
              <p className="text-sm text-[color:var(--app-text-muted)]">
                背景画像を除いたプロジェクト設定を保存します。
              </p>
              <button
                className="w-full rounded-2xl border border-[color:var(--app-border)] px-3 py-3 text-sm font-semibold"
                onClick={onExportJson}
                type="button"
              >
                JSON をダウンロード
              </button>
            </section>

            {error ? (
              <div className="rounded-2xl bg-red-500/90 px-3 py-2 text-sm font-medium text-white">{error}</div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
