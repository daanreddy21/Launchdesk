import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, Check, SlidersHorizontal, X } from 'lucide-react';

export const JOB_TYPE_OPTIONS = [
  { label: 'Full-time', value: 'Full-time' },
  { label: 'Part-time', value: 'Part-time' },
  { label: 'Internship', value: 'Internship' },
  { label: 'Contract', value: 'Contract' },
];

export const WORK_MODE_OPTIONS = [
  { label: 'Remote', value: 'Remote' },
  { label: 'Hybrid', value: 'Hybrid' },
  { label: 'On-site', value: 'On-site' },
];

export const EXPERIENCE_OPTIONS = [
  { label: 'Fresher', value: 'Fresher' },
  { label: '1–3 years', value: '1-3 yrs' },
  { label: '3–6 years', value: '3-6 yrs' },
  { label: '6+ years', value: '6+ yrs' },
];

export const POSTED_DATE_OPTIONS = [
  { label: 'Last 24 hours', value: '24h' },
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
];

function FilterDropdown({
  label,
  options,
  selectedValues,
  multi = true,
  onToggle,
  isOpen,
  onOpenChange,
}) {
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const panelId = useId();
  const [alignRight, setAlignRight] = useState(false);

  const selectedCount = selectedValues.length;

  useEffect(() => {
    if (!isOpen) return;

    const triggerRect = triggerRef.current?.getBoundingClientRect();
    if (triggerRect && typeof window !== 'undefined') {
      setAlignRight(triggerRect.left + 230 > window.innerWidth - 16);
    }

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onOpenChange(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onOpenChange]);

  const focusOptionAt = (index) => {
    const items = panelRef.current?.querySelectorAll('[data-filter-option="true"]');
    if (!items || items.length === 0) return;
    const bounded = ((index % items.length) + items.length) % items.length;
    items[bounded]?.focus();
  };

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        onOpenChange(true);
        requestAnimationFrame(() => focusOptionAt(0));
      } else {
        focusOptionAt(0);
      }
    }
  };

  const handlePanelKeyDown = (e) => {
    const items = Array.from(
      panelRef.current?.querySelectorAll('[data-filter-option="true"]') || []
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      focusOptionAt(currentIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      focusOptionAt(currentIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      focusOptionAt(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      focusOptionAt(items.length - 1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => onOpenChange(!isOpen)}
        onKeyDown={handleTriggerKeyDown}
        className={`h-9 sm:h-[38px] px-3 rounded-lg border inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors ${
          selectedCount > 0
            ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5]'
            : isOpen
              ? 'bg-slate-50 border-slate-300 text-[#0F172A]'
              : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50 hover:border-slate-300'
        }`}
      >
        <span>{label}</span>
        {selectedCount > 0 && (
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#4F46E5] text-white text-[11px] font-semibold leading-none tabular-nums">
            {selectedCount}
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          id={panelId}
          ref={panelRef}
          role="group"
          aria-label={label}
          onKeyDown={handlePanelKeyDown}
          className={`absolute top-full mt-1.5 z-40 min-w-[216px] max-w-[calc(100vw-2rem)] bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-1.5 px-1.5 ${
            alignRight ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt) => {
            const checked = selectedValues.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={checked}
                data-filter-option="true"
                onClick={() => {
                  onToggle(opt.value);
                  if (!multi) {
                    onOpenChange(false);
                  }
                }}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs sm:text-sm transition-colors ${
                  checked
                    ? 'bg-[#EEF2FF]/70 text-[#4F46E5] font-medium'
                    : 'text-[#0F172A] hover:bg-slate-50'
                }`}
              >
                {multi ? (
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-[#4F46E5] border-[#4F46E5] text-white'
                        : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                      checked ? 'border-[#4F46E5] bg-white' : 'border-[#CBD5E1] bg-white'
                    }`}
                  >
                    {checked && <span className="w-2 h-2 rounded-full bg-[#4F46E5]" />}
                  </span>
                )}
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function JobFilterBar({
  selectedJobTypes,
  selectedWorkModes,
  selectedExperience,
  selectedPosted,
  onToggleJobType,
  onToggleWorkMode,
  onToggleExperience,
  onSelectPosted,
  onApplyMobileFilters,
  onClearAll,
  activeFilterCount,
  hasActiveFilters,
}) {
  const [openKey, setOpenKey] = useState(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  // Mobile sheet draft state (committed when clicking "Apply Filters")
  const [draftJobTypes, setDraftJobTypes] = useState(selectedJobTypes);
  const [draftWorkModes, setDraftWorkModes] = useState(selectedWorkModes);
  const [draftExperience, setDraftExperience] = useState(selectedExperience);
  const [draftPosted, setDraftPosted] = useState(selectedPosted);

  const sheetDialogRef = useRef(null);
  const sheetTitleId = useId();

  useEffect(() => {
    if (mobileSheetOpen) {
      setDraftJobTypes(selectedJobTypes);
      setDraftWorkModes(selectedWorkModes);
      setDraftExperience(selectedExperience);
      setDraftPosted(selectedPosted);
    }
  }, [mobileSheetOpen, selectedJobTypes, selectedWorkModes, selectedExperience, selectedPosted]);

  useEffect(() => {
    const dialog = sheetDialogRef.current;
    if (!dialog) return;

    if (mobileSheetOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileSheetOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileSheetOpen]);

  // Light-dismiss fallback for browsers lacking <dialog closedby="any">
  useEffect(() => {
    const dialog = sheetDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const toggleDraftList = (setter, value) => {
    setter((prev) => (prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]));
  };

  const handleApplyMobile = () => {
    onApplyMobileFilters({
      jobTypes: draftJobTypes,
      workModes: draftWorkModes,
      experience: draftExperience,
      posted: draftPosted,
    });
    setMobileSheetOpen(false);
  };

  const handleClearMobile = () => {
    setDraftJobTypes([]);
    setDraftWorkModes([]);
    setDraftExperience([]);
    setDraftPosted('');
    onClearAll();
  };

  return (
    <>
      {/* Desktop & Tablet Sticky Horizontal Filter Bar */}
      <div className="hidden md:block md:sticky md:top-16 z-20 mb-4">
        <div
          role="region"
          aria-label="Job filters"
          className="bg-white/95 backdrop-blur-sm border border-[#E2E8F0] rounded-xl px-3 py-2 min-h-[52px] flex flex-wrap items-center gap-2"
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#64748B] pr-1 select-none">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
            <span>Filters</span>
          </div>

          <span className="w-px h-5 bg-[#E2E8F0] mx-0.5" aria-hidden="true" />

          <FilterDropdown
            label="Job Type"
            options={JOB_TYPE_OPTIONS}
            selectedValues={selectedJobTypes}
            multi
            onToggle={onToggleJobType}
            isOpen={openKey === 'jobType'}
            onOpenChange={(open) => setOpenKey(open ? 'jobType' : null)}
          />

          <FilterDropdown
            label="Work Mode"
            options={WORK_MODE_OPTIONS}
            selectedValues={selectedWorkModes}
            multi
            onToggle={onToggleWorkMode}
            isOpen={openKey === 'workMode'}
            onOpenChange={(open) => setOpenKey(open ? 'workMode' : null)}
          />

          <FilterDropdown
            label="Experience"
            options={EXPERIENCE_OPTIONS}
            selectedValues={selectedExperience}
            multi
            onToggle={onToggleExperience}
            isOpen={openKey === 'experience'}
            onOpenChange={(open) => setOpenKey(open ? 'experience' : null)}
          />

          <FilterDropdown
            label="Posted Date"
            options={POSTED_DATE_OPTIONS}
            selectedValues={selectedPosted ? [selectedPosted] : []}
            multi={false}
            onToggle={onSelectPosted}
            isOpen={openKey === 'posted'}
            onOpenChange={(open) => setOpenKey(open ? 'posted' : null)}
          />

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setOpenKey(null);
                onClearAll();
              }}
              className="ml-auto h-9 px-2.5 rounded-lg text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] hover:bg-[#EEF2FF] transition-colors whitespace-nowrap"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Mobile Compact Filter Trigger Row */}
      <div className="md:hidden mb-4 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className={`inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors ${
            activeFilterCount > 0
              ? 'bg-[#EEF2FF] border-[#4F46E5] text-[#4F46E5]'
              : 'bg-white border-[#E2E8F0] text-[#0F172A] hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-[#4F46E5] text-white text-xs font-semibold tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-[#4F46E5] hover:bg-[#EEF2FF] transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Mobile Responsive Bottom Sheet Filter Drawer */}
      <dialog
        ref={sheetDialogRef}
        aria-labelledby={sheetTitleId}
        onClose={() => setMobileSheetOpen(false)}
        className="filter-sheet"
        {...({ closedby: 'any' })}
      >
        <div className="flex flex-col max-h-[85dvh]">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#4F46E5]" aria-hidden="true" />
              <h2 id={sheetTitleId} className="text-base font-bold text-[#0F172A]">
                Filters
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setMobileSheetOpen(false)}
              aria-label="Close filters"
              className="p-2 -mr-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-6 overflow-y-auto flex-1">
            <fieldset className="space-y-2.5">
              <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Job Type
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {JOB_TYPE_OPTIONS.map((opt) => {
                  const checked = draftJobTypes.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer text-sm transition-colors ${
                        checked
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/70 text-[#4F46E5] font-medium'
                          : 'border-[#E2E8F0] bg-white text-[#0F172A]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDraftList(setDraftJobTypes, opt.value)}
                        className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
              <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Work Mode
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {WORK_MODE_OPTIONS.map((opt) => {
                  const checked = draftWorkModes.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer text-sm transition-colors ${
                        checked
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/70 text-[#4F46E5] font-medium'
                          : 'border-[#E2E8F0] bg-white text-[#0F172A]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDraftList(setDraftWorkModes, opt.value)}
                        className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
              <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Experience
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {EXPERIENCE_OPTIONS.map((opt) => {
                  const checked = draftExperience.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer text-sm transition-colors ${
                        checked
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/70 text-[#4F46E5] font-medium'
                          : 'border-[#E2E8F0] bg-white text-[#0F172A]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDraftList(setDraftExperience, opt.value)}
                        className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
              <legend className="text-xs font-semibold uppercase tracking-wider text-[#64748B] mb-2">
                Posted Date
              </legend>
              <div className="space-y-2">
                {POSTED_DATE_OPTIONS.map((opt) => {
                  const checked = draftPosted === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer text-sm transition-colors ${
                        checked
                          ? 'border-[#4F46E5] bg-[#EEF2FF]/70 text-[#4F46E5] font-medium'
                          : 'border-[#E2E8F0] bg-white text-[#0F172A]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraftPosted((prev) => (prev === opt.value ? '' : opt.value))
                        }
                        className="w-4 h-4 rounded border-[#CBD5E1] accent-[#4F46E5]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>

          <div className="px-5 py-3.5 border-t border-[#E2E8F0] bg-white flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleClearMobile}
              className="flex-1 min-h-[42px] px-4 py-2 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={handleApplyMobile}
              className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-colors"
            >
              Apply Filters
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
