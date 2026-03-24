# MapOverlay Editor

ブラウザだけで画像に注釈を重ね、PNG と JSON に書き出せるシングルページアプリです。地図、旅行計画、スクリーンショットへの説明追加を想定しています。

## 主な機能

- PNG / JPG / WebP の背景画像読み込み
- Rectangle / Circle / Text / Pin / Arrow の注釈配置
- ドラッグ移動、リサイズ、Undo / Redo
- レイヤー順変更、ロック、表示切替
- プリセット適用
- PNG / JSON エクスポート
- LocalStorage 自動保存と復元

## スクリーンショット

`docs/` など任意の場所にスクリーンショットを追加してください。

## 使い方

1. `npm install`
2. `npm run dev`
3. 背景画像を読み込むか、ツールを選んでキャンバスをクリック
4. 右パネルでプロパティ調整、左パネルでレイヤー管理
5. `Export` から PNG または JSON を保存

## 開発

- 開発サーバー: `npm run dev`
- ローカル確認用ビルド: `npm run build`
- GitHub Pages 用ビルド: `npm run build:pages`
- ローカル preview: `npm run preview`

## デプロイ

GitHub Actions で `main` への push 時に GitHub Pages へデプロイします。
