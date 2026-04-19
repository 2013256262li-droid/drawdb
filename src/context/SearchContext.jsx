import { createContext, useState, useCallback, useMemo } from "react";
import { useDiagram } from "../hooks";

export const SearchContext = createContext(null);

export default function SearchContextProvider({ children }) {
  const { tables, relationships } = useDiagram();
  
  const [searchText, setSearchTextState] = useState("");
  const [isFilterMode, setIsFilterModeState] = useState(false);
  const [highlightedTableIds, setHighlightedTableIds] = useState([]);

  const isSearching = useMemo(() => {
    return searchText.trim() !== "";
  }, [searchText]);

  const isFilterActive = useMemo(() => {
    return isFilterMode && isSearching;
  }, [isFilterMode, isSearching]);

  const getRelatedTableIds = useCallback((tableIds) => {
    const relatedIds = new Set(tableIds);
    
    relationships.forEach(rel => {
      const startId = rel.startTableId;
      const endId = rel.endTableId;
      
      if (tableIds.includes(startId) && !relatedIds.has(endId)) {
        relatedIds.add(endId);
      }
      if (tableIds.includes(endId) && !relatedIds.has(startId)) {
        relatedIds.add(startId);
      }
    });
    
    return Array.from(relatedIds);
  }, [relationships]);

  const shouldShowRelationship = useCallback((rel) => {
    if (!isFilterActive) return true;
    
    const visibleTableIds = getRelatedTableIds(highlightedTableIds);
    return visibleTableIds.includes(rel.startTableId) && 
           visibleTableIds.includes(rel.endTableId);
  }, [isFilterActive, highlightedTableIds, getRelatedTableIds]);

  const shouldShowTable = useCallback((tableId) => {
    if (!isFilterActive) return true;
    
    const visibleTableIds = getRelatedTableIds(highlightedTableIds);
    return visibleTableIds.includes(tableId);
  }, [isFilterActive, highlightedTableIds, getRelatedTableIds]);

  const isRelatedTable = useCallback((tableId) => {
    if (!isFilterActive) return false;
    if (highlightedTableIds.includes(tableId)) return false;
    
    const relatedIds = getRelatedTableIds(highlightedTableIds);
    return relatedIds.includes(tableId);
  }, [isFilterActive, highlightedTableIds, getRelatedTableIds]);

  const searchResult = useMemo(() => {
    if (!isSearching) {
      return {
        matchedTables: [],
        matchedTableIds: [],
        allFieldMatches: [],
      };
    }

    const lowerSearchText = searchText.toLowerCase();
    const matchedTableIds = [];
    const matchedTables = [];
    const allFieldMatches = [];

    tables.forEach((table) => {
      const tableNameMatch = table.name.toLowerCase().includes(lowerSearchText);
      const fieldMatches = table.fields.filter(field => 
        field.name.toLowerCase().includes(lowerSearchText)
      );

      if (tableNameMatch || fieldMatches.length > 0) {
        matchedTableIds.push(table.id);
        matchedTables.push(table);
        
        if (fieldMatches.length > 0) {
          allFieldMatches.push(...fieldMatches.map(f => ({
            tableId: table.id,
            field: f
          })));
        }
      }
    });

    return {
      matchedTables,
      matchedTableIds,
      allFieldMatches,
    };
  }, [tables, searchText, isSearching]);

  const updateSearchAndHighlight = useCallback((text) => {
    setSearchTextState(text);
    
    const trimmed = text.trim();
    if (!trimmed) {
      setHighlightedTableIds([]);
    } else {
      const lowerSearchText = trimmed.toLowerCase();
      const matchedIds = [];
      
      tables.forEach((table) => {
        const tableNameMatch = table.name.toLowerCase().includes(lowerSearchText);
        const hasFieldMatch = table.fields.some(field => 
          field.name.toLowerCase().includes(lowerSearchText)
        );
        
        if (tableNameMatch || hasFieldMatch) {
          matchedIds.push(table.id);
        }
      });
      
      setHighlightedTableIds(matchedIds);
    }
  }, [tables]);

  const clearSearch = useCallback(() => {
    setSearchTextState("");
    setHighlightedTableIds([]);
    setIsFilterModeState(false);
  }, []);

  const toggleFilterMode = useCallback(() => {
    if (!isSearching) {
      return;
    }
    setIsFilterModeState(prev => !prev);
  }, [isSearching]);

  const isTableHighlighted = useCallback((tableId) => {
    return highlightedTableIds.includes(tableId);
  }, [highlightedTableIds]);

  const getTablePosition = useCallback((tableId) => {
    const table = tables.find(t => t.id === tableId);
    if (!table) return null;
    return { x: table.x, y: table.y };
  }, [tables]);

  return (
    <SearchContext.Provider
      value={{
        searchText,
        setSearchText: updateSearchAndHighlight,
        clearSearch,
        highlightedTableIds,
        isTableHighlighted,
        isSearching,
        isFilterMode,
        isFilterActive,
        setIsFilterMode: toggleFilterMode,
        shouldShowTable,
        shouldShowRelationship,
        isRelatedTable,
        getRelatedTableIds,
        searchResult,
        getTablePosition,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
}
