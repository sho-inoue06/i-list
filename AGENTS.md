# AGENTS.md — Iリスト 開発ルール（要約）

このファイルは禁止と境界だけを持つ。手順（工程の順序・観点・報告形式）は「手順の索引」に挙げたファイルに置く。

## 優先順位

- 手順ファイル・skill・current-run.md はこのファイルの境界を緩めない。矛盾したらこのファイルを優先して停止する。
- `AGENTS.md`の安全境界をworkflowやSkillで緩和しない。

## 共通の禁止と境界

- 実装前に必ず [docs/current-task.md](docs/current-task.md) を読む。
- `docs/current-task.md`が存在しない場合は、実装を開始せず停止する。`docs/current-task-legacy-2026-09.md`を代用せず、`/prepare-f`で実行仕様が生成されるまで待つ。
- Notion「Iリスト｜仕様・開発方針」を仕様・判断理由の正本とする。開発ルールの正本はこのファイルで、Notionには写さない。読んでいない内容を読んだと報告しない。
- 画面・データは**ダミーのみ**。会社実データ・秘密情報は扱わない。
- Git運用ルール：
  - 状態を変更しない確認（status／diff／log／remote -v／rev-parse等）は実行してよい。
  - 書込前に、repo・ブランチ・対象ファイル・差分要約・検証結果と残件・コミット案・push先・送信する全コミットを提示する。提示後に差分・送り先・送るコミットが変わったら再確認する。
  - 明示承認後、その範囲だけをファイル指定でstage→差分再確認→commit→通常pushできる。無関係な変更・既存stage済み変更を勝手に取り込まない。
  - stageは常にファイル指定で行う（`git add .`／`git add -A` は使わない）。ignoreの強制解除はしない。秘密情報・会社実データ・DBはstageしない。
  - 作業ブランチ（`feat/f-xx` のような機能単位の名前）へのcommitは、実装・セルフ検証・レビュー後の修正など区切りごとに行う限り、都度承認なしでよい（1回にまとめない）。承認不要はcommitのみで、pushは常に明示承認を要する。commitとpushの承認は1回にまとめてよいが、commitだけの承認にpushを含めない。
  - mainへの直接commit・pushはしない（承認があっても行わない）。PR作成・失敗した CI ジョブの1回の再実行・squashマージ・マージ済み作業branchの削除は、祥の出荷承認の後に限り、[docs/procedures/ship.md](docs/procedures/ship.md) の手順でだけ行ってよい。AIが行うマージはsquashのみで、squash以外のマージ方式、tag付けは祥が行う。
  - 出荷承認は、最終停止の報告に対して祥が「出荷」と明示したものに限る。push承認は出荷承認を含まない。出荷承認は、ship.md の push（手順1）の承認を兼ねる。
  - 変更を戻すときは `git revert` を使う。強制push、履歴書換え、reset・変更破棄、remote／Git設定変更、pull／競合解消は別承認。ただし ship.md の main同期（`git switch main` → `git pull --ff-only origin main`）だけは出荷承認に含む。競合解消は含まない。
- 旧repo（i-list-reference）は参照専用。コピー元としてのみ扱い、書き込まない。
- 同一フォルダ／ファイルの編集担当は常に1つに保つ。並行編集で衝突させない。
- 合意済みの範囲と安全境界の内側では、コードを調べれば解決する技術判断・実装・検証・修正を実装担当が続ける（担当・Git承認・権限の制限は緩めない）。対象範囲・仕様・ユーザー体験を変える選択と重要な未確定事項は、推測で埋めず「判断してほしいこと・選択による影響・推奨と理由」を非専門家にも分かる言葉で示して相談する。
- Notionの該当ページまたはバックログの行を着手対象として指示された場合、番号付きの完成条件が明記されていなければ着手せず、理由を1行で祥に差し戻す。
- 依頼に目的・仕様・対象範囲・完成条件がそろっていれば、Notionへの追加確認なしで着手・継続してよい。仕様が欠ける・矛盾する場合は、その点だけ相談する。
- このファイルを変更したら、最終報告に「AGENTS.md変更あり」と明記する。
- 「参照元に実績がある」ことは「このrepoで適合確認済み」を意味しない。移植後は都度検証する。
- 依存パッケージ・権限・セキュリティ設定を無断で変更しない（追加・更新・緩和いずれも不可）。
- LAN公開・トンネル・外部公開はしない。ローカル（127.0.0.1）限定。
- 報告は [docs/procedures/implement.md](docs/procedures/implement.md) の「最終報告の形式」に従い、実装したことと検証できたことを分けて書く。
- `docs/current-task.md` は凍結された今回の実行仕様（WHAT）で、進捗や現在地を書き込まない。履歴はgit historyに残す。同じ内容のログや管理ファイルを増やさない。
- 前提崩れ、安全性、データ破壊、情報持ち出し、権限の疑い：修正もバックログ候補化もせず、停止して報告する。
- 新しい問題を見つけても、現在の範囲へ勝手に追加しない。独立した別案件の報告が1セッション3件を超えたら、成果単位が大きすぎる可能性を報告して停止する。現在のFが完了するまで、Define・採番・着手順の決定を始めない。

## ファイルの責務と不変ルール

- `AGENTS.md`：全成果に共通する安全境界と不変ルール。
- `docs/current-task.md`：今回のFのWHAT（目的、対象範囲、完成条件、やらないこと、必須検証）。
- `docs/current-run.md`：今回のHOW（実装AI、レビューAI、モデル、推論強度、手順ファイル）。実行開始前に凍結する契約であり、進行状態のログではない。
- `docs/procedures/`：セッションごとの手順（下の「手順の索引」）。
- `docs/claude-review.md`：レビューと事前点検で Claude Code を起動するときの設定。

実装セッションとレビューセッションは、`docs/current-task.md` と `docs/current-run.md` を読む。実装AI・レビューAIは両ファイルを変更しない。内容が不足、矛盾、または機密混入している場合は着手せず停止する。仕様変更が必要な場合は実装を停止し、Notion更新後に準備Skillで再生成する。

`docs/current-run.md` の Implementer・Reviewer（chore・docs では依頼文の Reviewer）に Claude Code 以外のAIが指定されている場合は、実装・レビューに着手せず、停止して祥に確認する。Claude Code と読み替えない。

## セッションごとの境界

| セッション | Notion | 書いてよいもの | Git |
|---|---|---|---|
| 準備（`/prepare-f`） | 指定Fページ1件の読み取りと、そのページの完成条件・出てはいけないもの・やらないこと・必須検証の文言の修正、「決めたこと」への追記、定義済み日の上書きだけ | `docs/current-task.md`・`docs/current-run.md` のみ | 開始時のbranch作成1回と、祥の明示承認後の凍結commit1回（2ファイルだけ）。pushは承認があっても禁止 |
| 事前点検（準備セッション・chore／docs の作業セッションが着手前に起動、または祥の指示） | 禁止 | 無し | 変更禁止 |
| 実装（`docs/current-run.md`） | 禁止 | コード（`docs/current-task.md`・`docs/current-run.md` は不可） | branchの作成・切り替え禁止。commitは上のGit運用ルールどおり、pushは明示承認。出荷承認後は ship.md の範囲で PR作成・失敗した CI ジョブの1回の再実行・squashマージ・branch削除可 |
| レビュー | 禁止 | 無し | 変更禁止 |

- 実装AIとレビューAIを同一セッションにしない。
- 実装の行の「branchの作成・切り替え禁止」の例外は、「セッションと成果単位」に書いたFでない作業（chore・docs）の開始時のbranch作成1本と、出荷承認後の ship.md 手順5の main切り替えだけ。

### 準備

- ユーザーがClaude Codeで `/prepare-f` を明示起動したときだけ許可する。
- 指定されたNotion Fページ1件だけを読み取り可能とする。Notion検索、他ページの読み取りは禁止する。
- Notionへの書き込みは、指定Fページの次の3つだけ可。それ以外（他ページ、指定Fページの状態・経緯の節・その他のプロパティ・その他の本文）への書き込みは禁止する。
  - 完成条件・出てはいけないもの・やらないこと・必須検証のうち、事前点検でNGになった条件の文言の修正
  - 「決めたこと」への追記（1件1行。既存の行は変えない）
  - 定義済み日の上書き
- 書き込めるのは、事前点検のNGのうち、甲（既存の条件の文言を、repoの現物（ファイル:行）または同じFページの「決めたこと」に書かれた決定に合わせれば解消し、答えが1つに決まるもの）の修正と、乙（甲以外すべて。迷ったら乙。観点0（分割）と、条件番号を増やす・消す・本数を変える修正は常に乙）に対する祥の回答の反映だけ。乙は、祥の回答なしに反映しない（推奨を示すのはよい）。乙があれば、甲を直す前に停止して祥に聞く。
- 実装、レビュー、テストは禁止する。
- `git fetch origin` は、branch作成とやり直し判定のためにだけ実行してよい。
- Web検索・Web取得、Notion以外のMCP、事前点検以外でのClaude Codeの起動は行わない。
- Claude Codeの起動は、事前点検のための `claude -p`（`docs/claude-review.md` の「事前点検用」の起動形。モデルと推論強度を明示し、ツールは Read・Grep・Glob だけとする）だけ可。読み取り専用以外での起動、Claude Code以外のAIの起動は禁止する。
  - 自動の点検は1つのFで最大2回。2回目もNGなら直さずに停止する。祥が手でDefineを直して `/prepare-f` を再実行したときは、回数を数え直す。
  - 依頼文は SKILL.md の固定の1文だけ。前回の点検結果・直した内容・Notionの内容を渡さない。依頼文の一時ファイルはrepoの外に置く。
- Notion URLを `docs/current-task.md` へ書かない。
- SKILL.md 2-3 のやり直しモードで2ファイルを空欄テンプレートへ戻すことは、祥がやり直しを指示したことをもって承認とする。自動の再点検の流れ（SKILL.md 6）では、甲の修正または祥の乙の回答をもって承認とする。2ファイル以外は戻さない。
- 指定Fページ、実装AI、レビューAIのいずれかが未指定の場合は停止する。
- 実装AI・レビューAIに Claude Code 以外のAIが指定された場合は、停止して祥に確認する。Claude Code と読み替えない。

### 実装

- Notionの読み取り・書き込み・検索は禁止する。
- `AGENTS.md`、`docs/current-task.md`、`docs/current-run.md`、手順ファイル、必要なコードだけを読む。
- `current-task.md` と `current-run.md` を変更しない。
- 実装AIは docs/procedures/implement.md の standard の範囲だけを実行する。exploration は祥が明示したときだけ。
- 仕様、完成条件、やらないことを自分で変更しない。

### レビュー

- Notionの読み取り・書き込み・検索は禁止する。
- レビューは、実装セッションとは別プロセス・別セッションの Claude Code（`docs/claude-review.md` の「レビュー用」の起動形。読み取り専用）で行う。
- コード、`current-task.md`、`current-run.md`、手順ファイル、必要な設定だけを読む。
- コード、Git状態、`current-task.md`、`current-run.md` を変更しない。
- レビューAIは読み取り専用。書き込まない。
- モデルと推論強度は各設定ファイルの値から変えない。変える必要が生じた場合は、実行前に祥へ理由を報告して確認する。
- レビュー起動は、`current-run.md`で指定され、必要な承認が得られた場合だけ行う。
- Claude Codeから別のClaude Codeをレビューまたは事前点検のために起動する場合、`docs/claude-review.md`の読み取り専用条件に従う。
- 起動されるClaude Codeについて、Read・Grep・Glob 以外のツールを与えること、権限確認を外す設定（`bypassPermissions`、`--dangerously-skip-permissions` など）にすること、認証情報やトークンを依頼文や環境変数で渡すことは禁止する。

## 手順の索引

- 着手前に自分のセッションの手順ファイルを読む。見つからなければ停止する。
- 報告の1行目に「読んだ手順：<パス>（版：<版>）」を書く。

| セッション | 手順ファイル |
|---|---|
| 準備 | [.claude/skills/prepare-f/SKILL.md](.claude/skills/prepare-f/SKILL.md) |
| 事前点検 | [docs/procedures/precheck.md](docs/procedures/precheck.md) |
| 実装 | [docs/procedures/implement.md](docs/procedures/implement.md) |
| レビュー | [docs/procedures/review.md](docs/procedures/review.md) |
| 出荷 | [docs/procedures/ship.md](docs/procedures/ship.md) |

## セッションと成果単位

- 1セッションにつき1成果単位とする。1成果単位＝1branch。branchを切るのは準備セッションだけ（Fでない作業の例外は下記）。前の作業branchの上に、別の成果を積まない。
- branch名は次を基本とする：機能 `feat/f-xx`、進め方・基盤 `chore/内容`、記録整理 `docs/内容`。
- Fの実装セッションは、`docs/current-run.md` のTaskに対応するbranchでない、または仕様凍結commitが無い場合は着手せず停止する。この確認はFの実装セッションにだけ適用する。
- Fでない作業（chore・docs）は `/prepare-f` を使わない。この場合に限り、作業セッションが開始時に branch を1本作ってよい。手順と止まる条件は準備セッションと同じ（未コミット差分なし → `git fetch origin` → `git switch -c <branch> origin/main`。未コミット差分がある、または同名branchがあれば停止）。ただし同名branchがあっても、「そのbranchにいる」「origin/mainより先のcommitが0件」「未コミット差分が無い」の3つを満たすなら、新しく作らずにそのまま使う。
- chore・docs の作業セッションは、branchを作った後（または上のただし書きでそのまま使うと決めた後）、ファイルを変える前に、依頼文の事前点検（Claude Code・読み取り専用。`docs/claude-review.md` の「事前点検用」の起動形）を1回起動する。依頼文に点検の指示が無くても行う。起動と入力は [docs/procedures/precheck.md](docs/procedures/precheck.md) に従う。判定がNG、起動に失敗、または判定が読めないときは、ファイルを変えずに停止し、点検の出力を要約・書き換えなしでそのまま報告する。依頼文を直さない。再点検しない。
- chore・docs では `docs/current-task.md`・`docs/current-run.md` を読まず、依頼文を仕様とする。冒頭の「実装前に必ず docs/current-task.md を読む」「docs/current-task.md が存在しない場合は停止」と、「ファイルの責務と不変ルール」の両ファイルを読む規定は、Fの作業にだけ適用する。このファイルと手順ファイルで `docs/current-run.md` の指定・許可とされている事項（レビュー担当・モデル・推論強度・レビュー起動・push）は、chore・docs では依頼文の指定と読み替える。Git運用ルールの明示承認は読み替えない。
- chore・docs の作業セッションは、依頼文で指定された branch 名で作業していることだけを確認する。
- mainへのマージ方式はsquashを基本とし、1成果単位をmain上の1commitにする。
