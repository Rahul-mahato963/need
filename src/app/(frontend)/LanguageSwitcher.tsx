'use client'

import { useEffect, useState } from 'react'

import { translateText, type AppLanguage } from '@/lib/language'

const STORAGE_KEY = 'need-language'
const LANGUAGE_EVENT = 'need-language-change'

function getSavedLanguage(): AppLanguage {
  return window.localStorage.getItem(STORAGE_KEY) === 'ne' ? 'ne' : 'en'
}

function updateLanguage(language: AppLanguage) {
  window.localStorage.setItem(STORAGE_KEY, language)
  document.documentElement.lang = language === 'ne' ? 'ne' : 'en'
  window.dispatchEvent(new CustomEvent<AppLanguage>(LANGUAGE_EVENT, { detail: language }))
}

export function LanguageSwitcher() {
  const [language, setLanguage] = useState<AppLanguage>('en')

  useEffect(() => {
    const savedLanguage = getSavedLanguage()
    setLanguage(savedLanguage)
    document.documentElement.lang = savedLanguage === 'ne' ? 'ne' : 'en'
  }, [])

  return (
    <label className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-2 text-[0.8rem] font-bold text-white">
      <span aria-hidden="true">文</span>
      <span className="sr-only">Choose language</span>
      <select
        aria-label="Choose language"
        className="cursor-pointer bg-transparent text-white outline-none [&>option]:bg-white [&>option]:text-[#17221f]"
        data-language-control="true"
        onChange={(event) => {
          const nextLanguage = event.target.value === 'ne' ? 'ne' : 'en'
          setLanguage(nextLanguage)
          updateLanguage(nextLanguage)
        }}
        value={language}
      >
        <option value="en">English</option>
        <option value="ne">नेपाली</option>
      </select>
    </label>
  )
}

type LocalizedNode = { original: string; translated: string }

function localizeTextNode(node: Text, language: AppLanguage, states: WeakMap<Text, LocalizedNode>) {
  const parent = node.parentElement
  if (!parent || parent.closest('[data-language-control="true"]')) return
  if (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') return

  const previous = states.get(node)
  const original = previous && node.data === previous.translated ? previous.original : node.data
  const translated = translateText(original, language)
  states.set(node, { original, translated })
  if (node.data !== translated) node.data = translated
}

function localizeElement(element: Element, language: AppLanguage, states: WeakMap<Element, Map<string, LocalizedNode>>) {
  if (element.closest('[data-language-control="true"]')) return
  const previous = states.get(element) ?? new Map<string, LocalizedNode>()

  for (const attribute of ['aria-label', 'placeholder', 'title', 'alt']) {
    const current = element.getAttribute(attribute)
    if (current === null) continue
    const state = previous.get(attribute)
    const original = state && current === state.translated ? state.original : current
    const translated = translateText(original, language)
    previous.set(attribute, { original, translated })
    if (current !== translated) element.setAttribute(attribute, translated)
  }
  states.set(element, previous)
}

export function LanguageTranslator() {
  useEffect(() => {
    const textStates = new WeakMap<Text, LocalizedNode>()
    const attributeStates = new WeakMap<Element, Map<string, LocalizedNode>>()
    let language: AppLanguage = getSavedLanguage()

    const scan = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        localizeTextNode(node as Text, language, textStates)
        return
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return
      const element = node as Element
      localizeElement(element, language, attributeStates)
      element.querySelectorAll('*').forEach((child) => localizeElement(child, language, attributeStates))
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
      let textNode = walker.nextNode()
      while (textNode) {
        localizeTextNode(textNode as Text, language, textStates)
        textNode = walker.nextNode()
      }
    }

    document.body.childNodes.forEach(scan)

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'characterData') scan(mutation.target)
        if (mutation.type === 'attributes') scan(mutation.target)
        mutation.addedNodes.forEach(scan)
      }
    })
    observer.observe(document.body, { attributes: true, characterData: true, childList: true, subtree: true })
    observer.observe(document.head, { attributes: true, characterData: true, childList: true, subtree: true })

    const handleLanguageChange = (event: Event) => {
      language = (event as CustomEvent<AppLanguage>).detail
      document.documentElement.lang = language === 'ne' ? 'ne' : 'en'
      document.body.childNodes.forEach(scan)
    }

    window.addEventListener(LANGUAGE_EVENT, handleLanguageChange)
    return () => {
      observer.disconnect()
      window.removeEventListener(LANGUAGE_EVENT, handleLanguageChange)
    }
  }, [])

  return null
}
