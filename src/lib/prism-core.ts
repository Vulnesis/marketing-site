// prism-core: load PrismJS core and pin it onto the global scope.
//
// PrismJS language components (`prismjs/components/prism-*`) mutate a bare
// global `Prism`. Core normally sets that global itself, but Rolldown (Vite 8)
// tree-shakes that side-effect away, leaving the components to throw
// "ReferenceError: Prism is not defined". Assigning the global explicitly here
// in a module separate from the component imports, so it is not hoisted below
// them: guarantees the global exists before any component evaluates.
import Prism from 'prismjs'

;

(globalThis as unknown as { Prism?: typeof Prism }).Prism = Prism

export default Prism
