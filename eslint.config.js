import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import hooks from 'eslint-plugin-react-hooks'
export default [
  {ignores:['dist/**','node_modules/**']},
  js.configs.recommended,
  {
    files:['**/*.{js,jsx,mjs}'],
    plugins:{react,'react-hooks':hooks},
    languageOptions:{ecmaVersion:'latest',sourceType:'module',parserOptions:{ecmaFeatures:{jsx:true}},globals:{...globals.browser,...globals.node}},
    settings:{react:{version:'19'}},
    rules:{
      'react/jsx-uses-vars':'error','react/jsx-uses-react':'off','react/jsx-no-undef':'error',
      'react-hooks/rules-of-hooks':'error','react-hooks/exhaustive-deps':'warn',
      'no-unused-vars':['warn',{args:'none',caughtErrors:'none'}],'no-empty':'off',
      'no-control-regex':'off','react/jsx-key':'warn','react/no-unknown-property':'off'
    }
  }
]
