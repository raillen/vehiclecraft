// Full-width top header bar (h-12): brand + version + inline mesh metrics on the left;
// live search (Ctrl+K / /), Reset, Help, Theme toggle (☀️/🌙) and primary Exportar 3D CTA on the right.
import { Box, CircleHelp, FileCode, Moon, RotateCcw, Search, Sun, Triangle, X } from 'lucide';
import type { SessionSnapshot } from '../agent/commands';
import { APP_VERSION } from '../app-version';
import type { VehiclePreset } from '../model/presets';
import { createEl, createIcon, formatBytes, meshBytes } from './dom';
import {
  searchStudio,
  type SearchableParameter,
  type StudioSearchParameterResult,
  type StudioSearchPresetResult,
} from './studio-search';

export interface TopBarOptions {
  readonly onReset: () => void;
  readonly onOpenHelp: () => void;
  readonly onToggleTheme: () => void;
  readonly onExportGlb: () => void;
  readonly onSelectPreset: (presetId: string) => void;
  readonly onSelectParameter: (key: string) => void;
  readonly onSearchChange: (query: string) => void;
  readonly getSearchContext: () => {
    readonly presets: readonly VehiclePreset[];
    readonly parameters: readonly SearchableParameter[];
  };
}

export interface TopBarController {
  readonly element: HTMLElement;
  update(snapshot: SessionSnapshot): void;
  focusSearch(): void;
  clearSearch(): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

type SearchChoice = StudioSearchPresetResult | StudioSearchParameterResult;

const TOP_ICON_BUTTON =
  'w-8 h-8 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#181e29] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0';

export function createTopBar(options: TopBarOptions): TopBarController {
  const header = createEl(
    'header',
    'h-12 shrink-0 w-full bg-white dark:bg-[#151a24] border-b border-slate-200/90 dark:border-slate-800/90 px-2.5 sm:px-4 flex items-center justify-between gap-2 z-50 relative',
  );

  // ---- left: brand + divider + inline metrics ----
  const left = createEl('div', 'flex items-center gap-2.5 sm:gap-3 min-w-0');
  const brand = createEl('div', 'flex items-center gap-2 shrink-0');
  const brandIcon = createEl(
    'span',
    'w-7 h-7 rounded-lg bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0',
  );
  brandIcon.appendChild(createIcon(Box, 15));
  const brandText = createEl('div', 'hidden sm:block leading-tight');
  const brandTitle = createEl(
    'div',
    'text-[12.5px] sm:text-[13px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap',
  );
  brandTitle.append(
    createEl('span', 'font-bold', 'VehicleCraft'),
    createEl('span', 'hidden sm:inline font-semibold text-slate-700 dark:text-slate-200 ml-1', 'Studio'),
  );
  brandText.append(
    brandTitle,
    createEl('div', 'text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-none mt-0.5 whitespace-nowrap', `v${APP_VERSION} Alpha`),
  );
  brand.append(brandIcon, brandText);

  const divider = createEl('span', 'hidden xl:block w-px h-5 bg-slate-200 dark:bg-slate-700 shrink-0');
  const metrics = createEl(
    'div',
    'hidden xl:flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300 tabular-nums shrink-0',
  );
  metrics.setAttribute('aria-label', 'Métricas da malha');

  const buildMetric = (iconNode: typeof Triangle, label: string, labelAfterValue = true): { item: HTMLElement; value: HTMLElement } => {
    const item = createEl('span', 'flex items-center gap-1.5 whitespace-nowrap');
    const icon = createIcon(iconNode, 13);
    icon.classList.add('text-slate-400', 'dark:text-slate-500');
    const value = createEl('strong', 'font-semibold text-slate-800 dark:text-slate-100', '0');
    const unit = createEl('span', 'text-slate-500 dark:text-slate-400', label);
    item.append(icon, ...(labelAfterValue ? [value, unit] : [unit, value]));
    return { item, value };
  };

  const triMetric = buildMetric(Triangle, 'tris');
  const partsMetric = buildMetric(Box, 'peças');
  const sizeMetric = buildMetric(FileCode, 'malha');
  metrics.append(triMetric.item, partsMetric.item, sizeMetric.item);
  left.append(brand, divider, metrics);

  // ---- right: search + reset + help + theme + primary CTA ----
  const right = createEl('div', 'flex items-center gap-1.5 sm:gap-2 shrink-0');

  const mobileSearchToggle = createEl('button', `sm:hidden ${TOP_ICON_BUTTON}`);
  mobileSearchToggle.type = 'button';
  mobileSearchToggle.title = 'Pesquisar modelos e parâmetros (Ctrl+K)';
  mobileSearchToggle.setAttribute('aria-label', 'Abrir pesquisa');
  mobileSearchToggle.setAttribute('aria-expanded', 'false');
  mobileSearchToggle.appendChild(createIcon(Search, 14));

  const searchWrap = createEl(
    'div',
    'hidden sm:block sm:relative sm:w-44 md:w-52 lg:w-60',
  );
  const searchField = createEl('div', 'relative flex items-center');
  const searchLead = createEl('span', 'pointer-events-none absolute left-2.5 text-slate-400 dark:text-slate-500');
  searchLead.appendChild(createIcon(Search, 14));
  const searchInput = createEl(
    'input',
    'w-full h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-[#11151d] pl-8 pr-7 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#181e29] focus:border-[#0f6858] dark:focus:border-teal-400 transition-colors',
  );
  searchInput.type = 'search';
  searchInput.placeholder = 'Pesquisar';
  searchInput.setAttribute('aria-label', 'Pesquisar modelos e parâmetros (Ctrl+K ou /)');
  searchInput.setAttribute('role', 'combobox');
  searchInput.setAttribute('aria-autocomplete', 'list');
  searchInput.setAttribute('aria-controls', 'studio-search-listbox');
  searchInput.setAttribute('aria-expanded', 'false');
  const clearBtn = createEl(
    'button',
    'hidden absolute right-1.5 w-5 h-5 rounded-md text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-700/70 items-center justify-center cursor-pointer',
  );
  clearBtn.type = 'button';
  clearBtn.setAttribute('aria-label', 'Limpar pesquisa');
  clearBtn.appendChild(createIcon(X, 12));
  searchField.append(searchLead, searchInput, clearBtn);

  const searchPopover = createEl(
    'div',
    'hidden absolute right-0 left-0 sm:left-auto sm:w-80 mt-1.5 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 max-h-80 overflow-y-auto overflow-x-hidden studio-scroll z-50',
  );
  searchPopover.id = 'studio-search-listbox';
  searchPopover.setAttribute('role', 'listbox');
  searchPopover.setAttribute('aria-label', 'Resultados da pesquisa');
  searchWrap.append(searchField, searchPopover);

  let mobileSearchOpen = false;
  let activeIndex = -1;
  let currentChoices: SearchChoice[] = [];
  let choiceButtons: HTMLButtonElement[] = [];

  const syncMobileSearchVisibility = (): void => {
    const isDesktop = window.matchMedia('(min-width: 640px)').matches;
    if (isDesktop) {
      mobileSearchOpen = false;
      searchWrap.className = 'relative w-44 md:w-52 lg:w-60';
    } else if (mobileSearchOpen) {
      searchWrap.className =
        'absolute top-12 inset-x-2 p-2 rounded-xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-lg z-40';
    } else {
      searchWrap.className = 'hidden';
    }
    mobileSearchToggle.setAttribute('aria-expanded', String(mobileSearchOpen));
  };

  const closeSearchPopover = (): void => {
    searchPopover.classList.add('hidden');
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
    activeIndex = -1;
  };

  const syncActiveRow = (): void => {
    let activeId = '';
    choiceButtons.forEach((btn, idx) => {
      const active = idx === activeIndex;
      btn.setAttribute('aria-selected', String(active));
      btn.className = `w-full px-2.5 py-2 rounded-xl text-left flex items-start justify-between gap-2 transition-colors cursor-pointer ${
        active
          ? 'bg-[#e6f4f0] dark:bg-teal-950/65 text-[#0b4f43] dark:text-teal-200'
          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100/90 dark:hover:bg-slate-800/80'
      }`;
      if (active) {
        activeId = btn.id;
        btn.scrollIntoView({ block: 'nearest' });
      }
    });
    if (activeId) searchInput.setAttribute('aria-activedescendant', activeId);
    else searchInput.removeAttribute('aria-activedescendant');
  };

  const activateChoice = (choice: SearchChoice): void => {
    searchInput.value = '';
    clearBtn.classList.add('hidden');
    clearBtn.classList.remove('flex');
    options.onSearchChange('');
    closeSearchPopover();
    if (mobileSearchOpen) {
      mobileSearchOpen = false;
      syncMobileSearchVisibility();
    }
    if (choice.kind === 'preset') options.onSelectPreset(choice.id);
    else options.onSelectParameter(choice.key);
  };

  const renderSearchResults = (): void => {
    const query = searchInput.value;
    const hasQuery = query.trim().length > 0;
    clearBtn.classList.toggle('hidden', !hasQuery);
    clearBtn.classList.toggle('flex', hasQuery);

    if (!hasQuery) {
      currentChoices = [];
      choiceButtons = [];
      closeSearchPopover();
      return;
    }

    const context = options.getSearchContext();
    const results = searchStudio({
      query,
      presets: context.presets,
      parameters: context.parameters,
    });

    currentChoices = [...results.presets, ...results.parameters];
    choiceButtons = [];
    searchPopover.replaceChildren();

    if (currentChoices.length === 0) {
      searchPopover.appendChild(
        createEl(
          'div',
          'px-3 py-4 text-center text-xs text-slate-500 dark:text-slate-400',
          'Nenhum modelo ou parâmetro encontrado.',
        ),
      );
      searchPopover.classList.remove('hidden');
      searchInput.setAttribute('aria-expanded', 'true');
      searchInput.removeAttribute('aria-activedescendant');
      return;
    }

    const addHeading = (title: string): void => {
      searchPopover.appendChild(
        createEl(
          'div',
          'px-2.5 pt-1.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400',
          title,
        ),
      );
    };

    if (results.presets.length > 0) {
      addHeading(`Modelos (${results.presets.length})`);
      for (const preset of results.presets) {
        const btn = createEl('button', '');
        btn.type = 'button';
        btn.id = `studio-search-option-${choiceButtons.length}`;
        btn.setAttribute('role', 'option');
        const main = createEl('div', 'flex-1 min-w-0');
        main.append(
          createEl('div', 'text-xs font-semibold truncate', preset.label),
          createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400 truncate', preset.description),
        );
        const tag = createEl(
          'span',
          'shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300',
          'Modelo',
        );
        btn.append(main, tag);
        btn.addEventListener('click', () => activateChoice(preset));
        searchPopover.appendChild(btn);
        choiceButtons.push(btn);
      }
    }

    if (results.parameters.length > 0) {
      addHeading(`Parâmetros (${results.parameters.length})`);
      for (const param of results.parameters) {
        const btn = createEl('button', '');
        btn.type = 'button';
        btn.id = `studio-search-option-${choiceButtons.length}`;
        btn.setAttribute('role', 'option');
        const main = createEl('div', 'flex-1 min-w-0');
        main.append(
          createEl('div', 'text-xs font-semibold truncate', param.label),
          createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400 truncate', `${param.tabLabel} · ${param.groupLabel}`),
        );
        const tag = createEl(
          'span',
          'shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-[#e6f4f0] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300',
          param.tabLabel,
        );
        btn.append(main, tag);
        btn.addEventListener('click', () => activateChoice(param));
        searchPopover.appendChild(btn);
        choiceButtons.push(btn);
      }
    }

    activeIndex = 0;
    syncActiveRow();
    searchPopover.classList.remove('hidden');
    searchInput.setAttribute('aria-expanded', 'true');
  };

  searchInput.addEventListener('input', () => {
    options.onSearchChange(searchInput.value);
    renderSearchResults();
  });
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim().length > 0) renderSearchResults();
  });
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!searchPopover.classList.contains('hidden')) {
        closeSearchPopover();
      } else if (searchInput.value) {
        searchInput.value = '';
        options.onSearchChange('');
        renderSearchResults();
      } else {
        const wasMobileOpen = mobileSearchOpen;
        mobileSearchOpen = false;
        syncMobileSearchVisibility();
        searchInput.blur();
        if (wasMobileOpen) mobileSearchToggle.focus();
      }
      return;
    }
    if (currentChoices.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % currentChoices.length;
      syncActiveRow();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + currentChoices.length) % currentChoices.length;
      syncActiveRow();
    } else if (event.key === 'Enter') {
      const selected = currentChoices[activeIndex >= 0 ? activeIndex : 0];
      if (selected) {
        event.preventDefault();
        activateChoice(selected);
      }
    }
  });

  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    options.onSearchChange('');
    renderSearchResults();
    searchInput.focus();
  });

  mobileSearchToggle.addEventListener('click', (event) => {
    event.stopPropagation();
    mobileSearchOpen = !mobileSearchOpen;
    syncMobileSearchVisibility();
    if (mobileSearchOpen) searchInput.focus();
    else closeSearchPopover();
  });

  const resetButton = createEl(
    'button',
    'h-8 px-2 sm:px-2.5 rounded-lg border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#181e29] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0',
  );
  resetButton.type = 'button';
  resetButton.title = 'Restaurar parâmetros destravados para o carro inicial';
  resetButton.setAttribute('aria-label', 'Restaurar parâmetros');
  resetButton.append(createIcon(RotateCcw, 13), createEl('span', 'hidden sm:inline', 'Restaurar'));
  resetButton.addEventListener('click', options.onReset);

  const helpButton = createEl('button', TOP_ICON_BUTTON);
  helpButton.type = 'button';
  helpButton.title = 'Sobre o VehicleCraft Studio e atalhos';
  helpButton.setAttribute('aria-label', 'Sobre o VehicleCraft Studio e atalhos');
  helpButton.appendChild(createIcon(CircleHelp, 15));
  helpButton.addEventListener('click', options.onOpenHelp);

  const themeButton = createEl(
    'button',
    `${TOP_ICON_BUTTON} text-slate-700 dark:text-amber-300`,
  );
  themeButton.type = 'button';
  themeButton.title = 'Alternar tema claro / escuro';
  themeButton.setAttribute('aria-label', 'Alternar tema claro ou escuro');
  themeButton.appendChild(createIcon(Sun, 15));
  themeButton.addEventListener('click', options.onToggleTheme);

  const exportButton = createEl(
    'button',
    'h-8 px-3 sm:px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0',
    'Exportar 3D',
  );
  exportButton.type = 'button';
  exportButton.title = 'Exportar modelo 3D em formato GLB 2.0';
  exportButton.addEventListener('click', options.onExportGlb);

  right.append(mobileSearchToggle, searchWrap, resetButton, helpButton, themeButton, exportButton);
  header.append(left, right);

  const onDocumentClick = (event: MouseEvent): void => {
    const target = event.target as Node | null;
    if (!target) return;
    if (!searchWrap.contains(target) && !mobileSearchToggle.contains(target)) {
      closeSearchPopover();
      if (mobileSearchOpen) {
        mobileSearchOpen = false;
        syncMobileSearchVisibility();
      }
    }
  };
  document.addEventListener('click', onDocumentClick);
  window.addEventListener('resize', syncMobileSearchVisibility);
  syncMobileSearchVisibility();

  return {
    element: header,
    update(snapshot) {
      const { asset, viewport } = snapshot;
      triMetric.value.textContent = asset.metrics.triangleCount.toLocaleString('pt-BR');
      partsMetric.value.textContent = String(asset.metrics.partCount);
      sizeMetric.value.textContent = formatBytes(meshBytes(asset.parts));
      const isDark = viewport.theme === 'dark';
      themeButton.replaceChildren(createIcon(isDark ? Moon : Sun, 15));
      themeButton.setAttribute('aria-pressed', String(isDark));
    },
    focusSearch() {
      if (!window.matchMedia('(min-width: 640px)').matches) {
        mobileSearchOpen = true;
        syncMobileSearchVisibility();
      }
      searchInput.focus();
      searchInput.select();
      if (searchInput.value.trim().length > 0) renderSearchResults();
    },
    clearSearch() {
      searchInput.value = '';
      options.onSearchChange('');
      renderSearchResults();
    },
    setVisible(visible) {
      header.classList.toggle('hidden', !visible);
      if (!visible) closeSearchPopover();
    },
    dispose() {
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('resize', syncMobileSearchVisibility);
    },
  };
}
