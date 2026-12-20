import React, { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Plus } from 'lucide-react';
import {
  AXIS_MAP,
  AxisId,
  ClinicalAxis,
  ClinicianPrefs,
  ConditionalModule,
  ITEM_INDEX,
  ItemDetail,
  MarkStatus,
  SessionState,
  getGroupItems,
  isItemLockedFromHiding,
  isModuleAutoTriggered,
  isModuleOpen,
} from '../data/clinicalData';
import { DetailDrawer, SymptomChip } from './SymptomChip';

interface AxisSectionProps {
  axis: ClinicalAxis;
  session: SessionState;
  prefs: ClinicianPrefs;
  expandedItemId: string | null;
  isEditMode: boolean;
  showQuestions: boolean;
  aiTaggedIds: Set<string>;
  flashedId: string | null;
  onTogglePlus: (id: string) => void;
  onToggleMinus: (id: string) => void;
  onToggleUncertain: (id: string) => void;
  onSetStatus: (id: string, status: MarkStatus) => void;
  onOpenDrawer: (id: string) => void;
  onUpdateDetail: (id: string, patch: Partial<ItemDetail>) => void;
  onClearMark: (id: string) => void;
  onCloseDrawer: () => void;
  onSetChoice: (choiceId: string, value: string) => void;
  onSetText: (textId: string, value: string) => void;
  onMarkRestNo: (groupId: string) => void;
  onAddCustomItem: (groupId: string, label: string, permanent: boolean) => void;
  onEditToggleItem: (id: string) => void;
  onToggleModule: (moduleId: string, open: boolean) => void;
  onToggleRestRdmNormal: () => void;
  onJumpToAxis: (axisId: AxisId) => void;
}

export const AxisSection: React.FC<AxisSectionProps> = ({
  axis,
  session,
  prefs,
  expandedItemId,
  isEditMode,
  showQuestions,
  aiTaggedIds,
  flashedId,
  onTogglePlus,
  onToggleMinus,
  onToggleUncertain,
  onSetStatus,
  onOpenDrawer,
  onUpdateDetail,
  onClearMark,
  onCloseDrawer,
  onSetChoice,
  onSetText,
  onMarkRestNo,
  onAddCustomItem,
  onEditToggleItem,
  onToggleModule,
  onToggleRestRdmNormal,
  onJumpToAxis,
}) => {
  const [addingGroupId, setAddingGroupId] = useState<string | null>(null);
  const [newItemLabel, setNewItemLabel] = useState('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const g of axis.groups) {
      if (g.collapsibleDefault) initial[g.id] = true;
    }
    return initial;
  });

  const hiddenSet = new Set(prefs.hiddenIds);

  const handleAddSubmit = (groupId: string) => {
    const trimmed = newItemLabel.trim();
    if (!trimmed) return;
    onAddCustomItem(groupId, trimmed, isEditMode);
    setNewItemLabel('');
    setAddingGroupId(null);
  };

  const renderModule = (mod: ConditionalModule) => {
    const autoTriggered = isModuleAutoTriggered(mod, session);
    const alreadyMarkedLabels = (mod.relatedSummaryIds ?? [])
      .filter((id) => session.marks[id] === '+')
      .map((id) => ITEM_INDEX[id]?.item.label)
      .filter(Boolean);

    const activeModItem = mod.items.find((i) => i.id === expandedItemId);
    const activeModStatus = activeModItem ? session.marks[activeModItem.id] : undefined;

    return (
      <div
        key={mod.id}
        id={`mod-${mod.id}`}
        className={`mt-5 rounded-xl border p-4 ${
          axis.isSafety
            ? 'border-rose-200 bg-rose-50/70 dark:border-rose-900/70 dark:bg-rose-950/30'
            : 'border-blue-200/80 bg-blue-50/55 dark:border-blue-900/60 dark:bg-blue-950/25'
        } ${flashedId === mod.id ? 'animate-clinical-flash' : ''}`}
      >
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="font-clinical-mono text-[12.5px] font-medium text-[#1e3a8a] dark:text-blue-300">
              {mod.code}
            </span>
            <h3 className="text-[16.5px] font-bold text-slate-900 dark:text-slate-100">
              {mod.title}
            </h3>
            {autoTriggered && (
              <span className="text-[12px] text-slate-500 dark:text-slate-400">
                · işaretlerden açıldı
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onToggleModule(mod.id, false)}
            className="min-h-[34px] text-[13.5px] font-medium text-[#1e3a8a] underline underline-offset-2 hover:opacity-80 dark:text-blue-300"
          >
            Modülü kapat
          </button>
        </div>

        <p className="mb-3 max-w-[72ch] text-[14px] leading-relaxed text-slate-600 dark:text-slate-300">
          {mod.description}
        </p>

        {alreadyMarkedLabels.length > 0 && (
          <p className="mb-3 text-[13.5px] text-[#1e3a8a] dark:text-blue-300">
            <strong>Zaten işaretli:</strong> {alreadyMarkedLabels.join(', ')}.
          </p>
        )}

        {mod.choiceFields && mod.choiceFields.length > 0 && (
          <div className="mb-3 space-y-2.5">
            {mod.choiceFields.map((cf) => (
              <div key={cf.id} className="flex flex-wrap items-center gap-2">
                <span className="min-w-[200px] text-[14.5px] font-medium text-slate-800 dark:text-slate-200">
                  {cf.label}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {cf.options.map((opt) => {
                    const selected = session.choices[cf.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => onSetChoice(cf.id, opt)}
                        className={`min-h-[38px] rounded-lg border px-3 text-[14px] transition-colors ${
                          selected
                            ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {mod.items.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {mod.items.map((item) => {
              const locked = isItemLockedFromHiding(item.id);
              const hidden = !locked && hiddenSet.has(item.id);
              if (hidden && !isEditMode) return null;
              return (
                <SymptomChip
                  key={item.id}
                  item={item}
                  status={session.marks[item.id]}
                  detail={session.details[item.id]}
                  isExpanded={expandedItemId === item.id}
                  isEditMode={isEditMode}
                  showQuestions={showQuestions}
                  isHiddenInPrefs={hidden}
                  isLockedFromHiding={locked}
                  isAiTagged={aiTaggedIds.has(item.id)}
                  isFlashed={flashedId === item.id}
                  tone={axis.isSafety ? 'safety' : 'default'}
                  onTogglePlus={onTogglePlus}
                  onToggleMinus={onToggleMinus}
                  onToggleUncertain={onToggleUncertain}
                  onOpenDrawer={onOpenDrawer}
                  onEditToggleItem={onEditToggleItem}
                />
              );
            })}
          </div>
        )}

        {activeModItem && !isEditMode && (
          <DetailDrawer
            item={activeModItem}
            status={activeModStatus}
            detail={session.details[activeModItem.id] ?? {}}
            defaultSource={activeModItem.defaultSource}
            onSetStatus={onSetStatus}
            onUpdateDetail={onUpdateDetail}
            onClearMark={onClearMark}
            onClose={onCloseDrawer}
          />
        )}

        {mod.textFields && mod.textFields.length > 0 && (
          <div className="mt-3.5 space-y-2.5">
            {mod.textFields.map((tf) => {
              const currentVal = session.texts[tf.id] ?? '';
              return (
                <div key={tf.id} className="space-y-1.5">
                  <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-300">
                    {tf.label}
                    {tf.multiline ? (
                      <textarea
                        rows={3}
                        value={currentVal}
                        onChange={(e) => onSetText(tf.id, e.target.value)}
                        placeholder={tf.placeholder}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    ) : (
                      <input
                        type="text"
                        value={currentVal}
                        onChange={(e) => onSetText(tf.id, e.target.value)}
                        placeholder={tf.placeholder}
                        className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    )}
                  </label>

                  {tf.quickSnippets && tf.quickSnippets.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                        Hızlı ekle:
                      </span>
                      {tf.quickSnippets.map((snippet) => {
                        const alreadyIncluded = currentVal.includes(snippet);
                        return (
                          <button
                            key={snippet}
                            type="button"
                            onClick={() => {
                              if (alreadyIncluded) return;
                              const trimmed = currentVal.trim();
                              const next = trimmed ? `${trimmed} ${snippet}` : snippet;
                              onSetText(tf.id, next);
                            }}
                            disabled={alreadyIncluded}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded-md border px-2.5 text-[12.5px] font-medium transition-colors ${
                              alreadyIncluded
                                ? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-[#1e3a8a] hover:text-[#1e3a8a] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300'
                            }`}
                          >
                            {alreadyIncluded ? (
                              <Check className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <Plus className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{snippet.replace(/\.$/, '')}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const openModules = axis.modules.filter((m) => isModuleOpen(m, session));
  const closedModules = axis.modules.filter((m) => !isModuleOpen(m, session));

  return (
    <section
      id={`axis-${axis.id}`}
      className={`border-b border-slate-200 py-7 dark:border-slate-800 ${
        axis.isSafety
          ? '-mx-4 rounded-xl bg-rose-50/55 px-4 sm:-mx-6 sm:px-6 dark:bg-rose-950/20'
          : ''
      } ${flashedId === axis.id ? 'animate-clinical-flash' : ''}`}
    >
      <div className="mb-3">
        <h2
          className={`text-[21px] font-bold tracking-tight ${
            axis.isSafety ? 'text-[#b3142b] dark:text-rose-400' : 'text-slate-900 dark:text-slate-100'
          }`}
        >
          {axis.title}
        </h2>
        <p className="mt-1 max-w-[72ch] text-[15.5px] text-slate-700 dark:text-slate-300">
          {axis.question}
        </p>
        <p className="mt-1 max-w-[74ch] text-[13.5px] text-slate-500 dark:text-slate-400">
          {axis.tip}
        </p>
      </div>

      {/* Axis-level text fields (e.g. Başvuru) */}
      {axis.textFields && axis.textFields.length > 0 && (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {axis.textFields.map((tf) => (
            <label
              key={tf.id}
              className={`flex flex-col gap-1 text-[13.5px] font-semibold text-slate-700 dark:text-slate-300 ${
                tf.id === 'bas_yakinma' || tf.id === 'bas_takip_baglam' ? 'sm:col-span-2' : ''
              }`}
            >
              {tf.label}
              <input
                type="text"
                value={session.texts[tf.id] ?? ''}
                onChange={(e) => onSetText(tf.id, e.target.value)}
                placeholder={tf.placeholder}
                className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-[15px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          ))}
        </div>
      )}

      {/* Axis-level choice fields (Başlangıç / Seyir) */}
      {axis.choiceFields && axis.choiceFields.length > 0 && (
        <div className="mb-4 space-y-2.5">
          {axis.choiceFields.map((cf) => (
            <div key={cf.id} className="flex flex-wrap items-center gap-2">
              <span className="w-24 shrink-0 text-[14px] font-semibold text-slate-700 dark:text-slate-300">
                {cf.label}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {cf.options.map((opt) => {
                  const selected = session.choices[cf.id] === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onSetChoice(cf.id, opt)}
                      className={`min-h-[38px] rounded-lg border px-3 text-[14px] transition-colors ${
                        selected
                          ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Symptom Groups */}
      <div className="space-y-5">
        {axis.groups.map((group) => {
          const items = getGroupItems(group, prefs, session, isEditMode);
          const permanentIds = new Set((prefs.customItems[group.id] ?? []).map((x) => x.id));
          const isCollapsed = Boolean(collapsedGroups[group.id]) && !items.some((i) => session.marks[i.id]);
          const activeGroupItem = items.find((i) => i.id === expandedItemId);
          const activeGroupStatus = activeGroupItem ? session.marks[activeGroupItem.id] : undefined;

          return (
            <div
              key={group.id}
              id={`group-${group.id}`}
              className={
                group.isObservation
                  ? 'rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-900/70'
                  : group.id === 'tibbi_tedavi_plan'
                    ? 'rounded-xl border border-blue-200/80 bg-blue-50/35 p-4 dark:border-blue-900/60 dark:bg-blue-950/20'
                    : ''
              }
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {group.collapsibleDefault ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                      }
                      aria-expanded={!isCollapsed}
                      className="inline-flex min-h-[34px] items-center gap-1 text-[15.5px] font-bold text-slate-800 hover:text-[#1e3a8a] dark:text-slate-100 dark:hover:text-blue-300"
                    >
                      {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      <span>{group.title}</span>
                    </button>
                  ) : (
                    <h3
                      className={`text-[15.5px] font-bold ${
                        group.tone === 'protective'
                          ? 'text-[#1e3a8a] dark:text-blue-300'
                          : group.tone === 'safety'
                            ? 'text-[#b3142b] dark:text-rose-300'
                            : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {group.title}
                    </h3>
                  )}

                  {group.isObservation && (
                    <span className="text-[12.5px] font-medium text-slate-500 dark:text-slate-400">
                      · Otomatik Kaynak: Gözlem
                    </span>
                  )}
                  {group.warningNote && (
                    <span className="text-[12.5px] font-medium text-[#b3142b] dark:text-rose-300">
                      · {group.warningNote}
                    </span>
                  )}
                </div>

                {!isCollapsed && (
                  <div className="flex flex-wrap items-center gap-3">
                    {group.isObservation && !isEditMode && (
                      <button
                        type="button"
                        aria-pressed={session.restRdmNormal}
                        onClick={onToggleRestRdmNormal}
                        title="Boş oturumda bile tam olağan RDM notunu hemen etkinleştirir; işaretlenen bulgular tam düz yazı RDM içine otomatik yedirilir"
                        className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                          session.restRdmNormal
                            ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-500 dark:bg-teal-600'
                            : 'border-teal-300 bg-white text-teal-900 hover:border-teal-500 hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-950 dark:text-teal-200 dark:hover:bg-teal-950/50'
                        }`}
                      >
                        <Check className={`h-3.5 w-3.5 shrink-0 ${session.restRdmNormal ? 'opacity-100' : 'opacity-45'}`} />
                        <span>Geri kalan RDM olağan</span>
                      </button>
                    )}
                    {group.allowMarkRestNo &&
                      !axis.isSafety &&
                      !group.isObservation &&
                      group.id !== 'tibbi_genel' &&
                      !isEditMode && (
                        <button
                          type="button"
                          onClick={() => onMarkRestNo(group.id)}
                          className="min-h-[34px] text-[13.5px] font-medium text-[#1e3a8a] underline underline-offset-2 hover:opacity-80 dark:text-blue-300"
                        >
                          Kalanı sordum, yok
                        </button>
                      )}
                    {group.items.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddingGroupId((prev) => (prev === group.id ? null : group.id));
                          setNewItemLabel('');
                        }}
                        className="inline-flex min-h-[34px] items-center gap-1 text-[13.5px] font-medium text-slate-600 hover:text-[#1e3a8a] dark:text-slate-400 dark:hover:text-blue-300"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Madde ekle</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {!isCollapsed && (
                <>
                  {group.choiceFields && group.choiceFields.length > 0 && (
                    <div className="mb-3 space-y-2.5">
                      {group.choiceFields.map((cf) => (
                        <div key={cf.id} className="flex flex-wrap items-center gap-2">
                          <span className="min-w-[125px] text-[13.5px] font-semibold text-slate-700 dark:text-slate-300">
                            {cf.label}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {cf.options.map((opt) => {
                              const selected = session.choices[cf.id] === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() => onSetChoice(cf.id, opt)}
                                  className={`min-h-[36px] rounded-lg border px-3 text-[13.5px] transition-colors ${
                                    selected
                                      ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-blue-500 dark:bg-blue-600'
                                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {items.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {items.map((item) => {
                        const locked = isItemLockedFromHiding(item.id);
                        return (
                          <SymptomChip
                            key={item.id}
                            item={item}
                            status={session.marks[item.id]}
                            detail={session.details[item.id]}
                            isExpanded={expandedItemId === item.id}
                            isEditMode={isEditMode}
                            showQuestions={showQuestions}
                            isHiddenInPrefs={!locked && hiddenSet.has(item.id)}
                            isLockedFromHiding={locked}
                            isPermanentCustom={permanentIds.has(item.id)}
                            isAiTagged={aiTaggedIds.has(item.id)}
                            isFlashed={flashedId === item.id}
                            tone={group.tone ?? 'default'}
                            onTogglePlus={onTogglePlus}
                            onToggleMinus={onToggleMinus}
                            onToggleUncertain={onToggleUncertain}
                            onOpenDrawer={onOpenDrawer}
                            onEditToggleItem={onEditToggleItem}
                          />
                        );
                      })}
                    </div>
                  )}

                  {addingGroupId === group.id && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-lg border border-slate-300 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-950">
                      <input
                        type="text"
                        autoFocus
                        value={newItemLabel}
                        onChange={(e) => setNewItemLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSubmit(group.id);
                          } else if (e.key === 'Escape') {
                            setAddingGroupId(null);
                          }
                        }}
                        placeholder={
                          isEditMode
                            ? 'Listeye kalıcı belirti başlığı yazın...'
                            : 'Yalnızca bu hasta için belirti başlığı yazın...'
                        }
                        className="min-h-[38px] min-w-[200px] flex-1 rounded-md border border-slate-300 bg-white px-3 text-[14.5px] text-slate-900 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSubmit(group.id)}
                        className="min-h-[38px] rounded-md bg-[#1e3a8a] px-3.5 text-[13.5px] font-semibold text-white hover:bg-[#2340c4] dark:bg-blue-600"
                      >
                        {isEditMode ? 'Kalıcı ekle' : 'Ekle (+)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingGroupId(null)}
                        className="min-h-[38px] rounded-md border border-slate-300 px-3 text-[13.5px] text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        İptal
                      </button>
                    </div>
                  )}

                  {activeGroupItem && !isEditMode && (
                    <DetailDrawer
                      item={activeGroupItem}
                      status={activeGroupStatus}
                      detail={session.details[activeGroupItem.id] ?? {}}
                      defaultSource={
                        group.isObservation ? 'Gözlem' : activeGroupItem.defaultSource
                      }
                      onSetStatus={onSetStatus}
                      onUpdateDetail={onUpdateDetail}
                      onClearMark={onClearMark}
                      onClose={onCloseDrawer}
                    />
                  )}

                  {group.textFields && group.textFields.length > 0 && (
                    <div className="mt-3 space-y-3">
                      {group.textFields.map((tf) => {
                        const currentVal = session.texts[tf.id] ?? '';
                        return (
                          <div key={tf.id} className="space-y-1.5">
                            <label className="block text-[13.5px] font-semibold text-slate-700 dark:text-slate-300">
                              {tf.label}
                              {tf.multiline ? (
                                <textarea
                                  rows={2}
                                  value={currentVal}
                                  onChange={(e) => onSetText(tf.id, e.target.value)}
                                  placeholder={tf.placeholder}
                                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={currentVal}
                                  onChange={(e) => onSetText(tf.id, e.target.value)}
                                  placeholder={tf.placeholder}
                                  className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 bg-white px-3 text-[14.5px] font-normal text-slate-900 placeholder:text-slate-400 focus:border-[#2340c4] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                              )}
                            </label>

                            {tf.quickSnippets && tf.quickSnippets.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                                  Hızlı ekle:
                                </span>
                                {tf.quickSnippets.map((snippet) => {
                                  const alreadyIncluded = currentVal.includes(snippet);
                                  return (
                                    <button
                                      key={snippet}
                                      type="button"
                                      onClick={() => {
                                        if (alreadyIncluded) return;
                                        const trimmed = currentVal.trim();
                                        const next = trimmed ? `${trimmed} ${snippet}` : snippet;
                                        onSetText(tf.id, next);
                                      }}
                                      disabled={alreadyIncluded}
                                      className={`inline-flex min-h-[34px] items-center gap-1 rounded-md border px-2.5 text-[12.5px] font-medium transition-colors ${
                                        alreadyIncluded
                                          ? 'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300'
                                          : 'border-slate-300 bg-white text-slate-700 hover:border-[#1e3a8a] hover:text-[#1e3a8a] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300'
                                      }`}
                                    >
                                      {alreadyIncluded ? (
                                        <Check className="h-3.5 w-3.5 shrink-0" />
                                      ) : (
                                        <Plus className="h-3.5 w-3.5 shrink-0" />
                                      )}
                                      <span>{snippet.replace(/\.$/, '')}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Open Conditional Modules */}
      {openModules.map(renderModule)}

      {/* Closed Conditional Modules quick openers */}
      {closedModules.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-slate-500 dark:text-slate-400">
          <span className="font-medium">Koşullu modül aç:</span>
          {closedModules.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onToggleModule(mod.id, true)}
              className="min-h-[34px] font-medium text-[#1e3a8a] underline underline-offset-2 hover:opacity-80 dark:text-blue-300"
            >
              {mod.code} · {mod.title}
            </button>
          ))}
        </div>
      )}

      {/* Associative Linked Axes */}
      {axis.relatedAxes.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-800/80">
          <span className="text-[13px] font-semibold text-slate-500 dark:text-slate-400">
            Bağlantılı Alanlar:
          </span>
          {axis.relatedAxes.map((relId) => {
            const rel = AXIS_MAP[relId];
            if (!rel) return null;
            return (
              <button
                key={relId}
                type="button"
                onClick={() => onJumpToAxis(relId)}
                className={`min-h-[34px] rounded-md border px-2.5 text-[13.5px] font-medium transition-colors whitespace-nowrap ${
                  rel.isSafety
                    ? 'border-rose-300 bg-rose-50 text-[#b3142b] hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-[#1e3a8a] hover:text-[#1e3a8a] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-400 dark:hover:text-blue-300'
                }`}
              >
                {rel.order}. {rel.shortTitle} →
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
