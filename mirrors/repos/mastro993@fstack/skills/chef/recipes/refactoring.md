# Refactor

**You own the pin and the keep-or-revert call. The structure changes; the behavior holds.** A bug or missing feature found on the way is split out as a follow-up, and the structural change ships first.

1. **Pin the behavior** with [**implement**](../../implement/SKILL.md): the change is a characterization test, snapshot, or old-versus-new comparison that runs the code the refactor touches and records what it does today ([test-behavior-not-implementation.md](../references/test-behavior-not-implementation.md)). Where the area has no tests, implement's tdd run pins it as tdd's [legacy-code.md](../../tdd/references/legacy-code.md) says. A pin runs the code; a typecheck or lint pass only reads it. Done when the pin passes and is committed, before any structure moves.

2. **Target shape.** Name it with [**design**](../../design/SKILL.md), handing it the pinned area and what should get better. The target earns its place by deleting branches or impossible states, never by adding layers. Done when design's decision names the target and what it deletes.

3. **Build.**
   - By default, build on a branch with **implement**, handed the pin and the target as its requirements and "the pin passes" as its done-check, one step at a time with the pin green after each. Subtraction lands in its own commit before the reshape ([subtract-before-you-add.md](../references/subtract-before-you-add.md)); a replaced internal API moves every caller and goes in the same change ([end-state.md](../references/end-state.md)); after each rename, search for the old name in strings and docs too.
   - When the user asked for issues on GitHub or their tracker: [**create-issues**](../../create-issues/SKILL.md), with the target and the pin as the contract and the pin passing as an acceptance criterion of every issue. The run ends once the issues are filed, and chef routes them next.

   Done when implement reports a committed, reviewed branch with the pin green on it, or every issue create-issues planned is filed.

4. **Prove equivalence** on the real product with [**verify**](../../verify/SKILL.md), on the final branch against its base, each criterion an action whose result matches the base. When the build's report already quotes verify's verdict on the final branch, take that one ([prove-it-works.md](../references/prove-it-works.md)). Done when verify's verdict is verified and its rerun command is saved.

5. **Keep or revert.** Keep each part of the change only where it lowers reader load, and name where ([minimize-reader-load.md](../references/minimize-reader-load.md)); revert the rest, with the pin green after. Done when every kept part names its gain and every other part is reverted.

6. **Clean up.** Run [**comment-sweep**](../../comment-sweep/SKILL.md), then [**deslop**](../../deslop/SKILL.md), on the branch. Both leave their edits uncommitted; commit them once the pin and the build's checks still pass. Done when the tree is clean and those checks match the build's last run.

7. **Pull request.** When the task asks for one, open it with [**pr-open**](../../pr-open/SKILL.md); otherwise the work ends at the branch. Done when the PR link is in hand, or the branch is the hand-off.

**Reply:** the structure that changed, the pin it held against, the proof of equivalence, the reader-load gain, what was reverted, and the follow-ups. When the run ended at filed issues: the pin, the target, and each issue's link and title in create-issues' order.
