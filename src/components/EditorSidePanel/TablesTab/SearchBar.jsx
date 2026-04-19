import { useMemo } from "react";
import { useSelect, useTransform, useSettings, useDiagram } from "../../../hooks";
import { TreeSelect, Button, Tooltip } from "@douyinfe/semi-ui";
import { IconSearch, IconClose, IconFilter } from "@douyinfe/semi-icons";
import { ObjectType, Tab } from "../../../data/constants";
import { useTranslation } from "react-i18next";
import { useSearch } from "../../../hooks";
import { getTableHeight } from "../../../utils/utils";

export default function SearchBar({ tables }) {
  const { setSelectedElement, selectedElement } = useSelect();
  const { transform, setTransform } = useTransform();
  const { settings } = useSettings();
  const { t } = useTranslation();
  const {
    searchText,
    setSearchText,
    clearSearch,
    isSearching,
    isFilterMode,
    setIsFilterMode,
    searchResult,
    getTablePosition,
  } = useSearch();

  const treeData = useMemo(() => {
    return tables.map(({ id, name: parentName, fields }, i) => {
      const children = fields?.map(({ name }, j) => ({
        tableId: id,
        id: `${j}`,
        label: name,
        value: name,
        key: `${i}-${j}`,
      }));

      return {
        tableId: id,
        id: `${i}`,
        label: parentName,
        value: parentName,
        key: `${i}`,
        children,
      };
    });
  }, [tables]);

  const panToTable = (tableId) => {
    const pos = getTablePosition(tableId);
    if (!pos) return;

    const table = tables.find(t => t.id === tableId);
    if (!table) return;

    const tableHeight = getTableHeight(table, settings.tableWidth, settings.showComments);
    
    const centerX = pos.x + settings.tableWidth / 2;
    const centerY = pos.y + tableHeight / 2;

    const canvas = document.getElementById('diagram');
    let viewWidth = 800;
    let viewHeight = 600;
    
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      viewWidth = rect.width;
      viewHeight = rect.height;
    }

    const targetPanX = centerX - (viewWidth / 2) / transform.zoom;
    const targetPanY = centerY - (viewHeight / 2) / transform.zoom;

    setTransform((prev) => ({
      ...prev,
      pan: {
        x: targetPanX,
        y: targetPanY,
      },
    }));
  };

  const handleSearchChange = (value) => {
    setSearchText(value || "");
  };

  const handleSelect = (node) => {
    const { tableId, id, children } = node;

    setSelectedElement((prev) => ({
      ...prev,
      id: tableId,
      open: true,
      element: ObjectType.TABLE,
      currentTab: Tab.TABLES,
    }));

    const scrollEl = document.getElementById(`scroll_table_${tableId}`);
    if (scrollEl) {
      scrollEl.scrollIntoView({ behavior: "smooth" });
    }

    panToTable(tableId);

    if (!children) {
      setTimeout(() => {
        const fieldEl = document.getElementById(`scroll_table_${tableId}_input_${id}`);
        if (fieldEl) {
          fieldEl.focus();
        }
      }, 100);
    }
  };

  const handleClear = () => {
    clearSearch();
  };

  const matchCount = searchResult.matchedTableIds.length;

  return (
    <div className="flex gap-2 items-center">
      <div className="flex-1">
        <TreeSelect
          searchPosition="trigger"
          dropdownStyle={{ maxHeight: 400, overflow: "auto" }}
          treeData={treeData}
          prefix={<IconSearch />}
          emptyContent={<div className="p-3 popover-theme">{t("not_found")}</div>}
          filterTreeNode
          placeholder={t("search")}
          value={searchText || undefined}
          onSearch={handleSearchChange}
          onChange={handleSelect}
          onChangeWithObject
          className="w-full"
          showClear
          onClear={handleClear}
        />
      </div>
      
      {isSearching && (
        <>
          <Tooltip content={t("filter_matches_only")} position="bottom">
            <Button
              icon={<IconFilter />}
              theme={isFilterMode ? "solid" : "borderless"}
              type="tertiary"
              onClick={setIsFilterMode}
              style={{
                backgroundColor: isFilterMode ? "#2f68adb3" : undefined,
              }}
            />
          </Tooltip>
          <Tooltip content={t("clear_search")} position="bottom">
            <Button
              icon={<IconClose />}
              theme="borderless"
              type="tertiary"
              onClick={handleClear}
            />
          </Tooltip>
        </>
      )}
      
      {isSearching && (
        <div className="text-xs text-slate-500 whitespace-nowrap">
          {t("matched")}: {matchCount}
        </div>
      )}
    </div>
  );
}
