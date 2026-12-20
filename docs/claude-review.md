# Claude Code 起動設定（レビュー・事前点検）

レビューと事前点検のために、別プロセス・別セッションの Claude Code を読み取り専用で起動するときの設定。「レビュー用」と「事前点検用」の2つがあり、両者を混在させない。

## 前提

- 実行前に次を確認する。
  ```text
  command -v claude
  claude --version
  claude auth status --text
  ```
- CLIは次のように解決する。
  ```bash
  CLAUDE_BIN="${CLAUDE_BIN:-$(command -v claude)}"
  ```
- `CLAUDE_BIN`が解決できない場合は停止する。
- 認証方式は実行環境の確認事項とし、認証情報やトークンを、起動する Claude Code へ依頼文や環境変数で渡さない。
- 実行環境によって認証ストアへのアクセス承認が必要になる場合がある。
- 必要な場合はClaude起動コマンド1件だけを明示的に承認する。
- 権限確認を外す設定（bypassPermissions、--dangerously-skip-permissions など）にしない。
- Read・Grep・Glob 以外のツールを与えない（レビュー用は Read のみ）。

## レビュー用

### 設定

- model: claude-opus-5-5
- effort: medium（法規判定・データ破壊・境界値が重いFは high）
- 許可ツール: Read のみ
- Bash、Edit、Write、Web、MCP は与えない

### 起動形

$CLAUDE_BIN -p "$PROMPT" \
--model claude-opus-5-5 \
--effort medium \
--safe-mode \
--output-format json \
--permission-mode dontAsk \
--permission-prompts none \
--tools 'Read' \
--allowedTools 'Read' \
--mcp-config '{"mcpServers":{}}' \
--strict-mcp-config \
--no-session-persistence

## 事前点検用

### 設定

- model: claude-opus-5-5
- effort: high
- 許可ツール: Read・Grep・Glob だけ
- Bash、Edit、Write、Web、MCP は与えない

### 起動形

$CLAUDE_BIN -p "$PROMPT" \
--model claude-opus-5-5 \
--effort high \
--safe-mode \
--output-format json \
--permission-mode dontAsk \
--permission-prompts none \
--tools 'Read,Grep,Glob' \
--allowedTools 'Read,Grep,Glob' \
--mcp-config '{"mcpServers":{}}' \
--strict-mcp-config \
--no-session-persistence

## レビュー依頼に含めるもの

- docs/current-task.md の完成条件を基準にすること
- 対象ファイル・対象差分の範囲
- 指摘に完成条件番号または再現手順を付けること
- 命名・整形・リファクタリング・性能改善を指摘しないこと
- ファイル変更、Git操作、外部通信、MCP、Web、Notion を行わないこと
- 指摘がなければ「指摘なし」と回答すること

## 実行前後の確認

起動したセッションが branch、HEAD、git status --short、stage、git diff --stat を比較する。

## 検証済み

2026-09-24、読み取り専用の接続試験とダミー差分レビューに成功。
claude-sonnet-5 / effort low で完成条件番号と再現手順付きの指摘を取得。
Git状態は前後で不変。

2026-12-20、「事前点検用」の起動形の接続試験に成功（ダミーの短い依頼文）。
claude-opus-5-5 / effort high で終了コード0、出力を読み取れた。
Git状態は前後で不変。
