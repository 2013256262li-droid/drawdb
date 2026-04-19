import { createContext, useState, useCallback, useMemo } from "react";
import { useDiagram } from "../hooks";

export const SearchContext = createContext(null);

export default function SearchContextProvider({ children }) {
  const { tables, relationships } = useDiagram();
  
  const [searchText, setSearchText] = useState("");
  const [isFilterMode, setIsFilterMode] = useState(false);
  const [highlightedTableIds, setHighlightedTableIds] = useState([]);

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
    if (!isFilterMode || searchText.trim() === "") return true;
    
    const visibleTableIds = getRelatedTableIds(highlightedTableIds);
    return visibleTableIds.includes(rel.startTableId) && 
           visibleTableIds.includes(rel.endTableId);
  }, [isFilterMode, searchText, highlightedTableIds, getRelatedTableIds]);

  const shouldShowTable = useCallback((tableId) => {
    if (!isFilterMode || searchText.trim() === "") return true;
    
    const visibleTableIds = getRelatedTableIds(highlightedTableIds);
    return visibleTableIds.includes(tableId);
  }, [isFilterMode, searchText, highlightedTableIds, getRelatedTableIds]);

  const searchResult = useMemo(() => {
    if (!searchText.trim()) {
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
  }, [tables, searchText]);

  const updateSearch = useCallback((text) => {
    setSearchText(text);
    
    if (!text.trim()) {
      setHighlightedTableIds([]);
    } else {
      const lowerSearchText = text.toLowerCase();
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
    setSearchText("");
    setHighlightedTableIds([]);
    setIsFilterMode(false);
  }, []);

  const toggleFilterMode = useCallback(() => {
    setIsFilterMode(prev => !prev);
  }, []);

  const isTableHighlighted = useCallback((tableId) => {
    return highlightedTableIds.includes(tableId);
  }, [highlightedTableIds]);

  const isSearching = useMemo(() => {
    return searchText.trim() !== "";
  }, [searchText]);

  const getTablePosition = useCallback((tableId) => {
    const table = tables.find(t => t.id === tableId);
    if (!table) return null;
    return { x: table.x, y: table.y };
  }, [tables]);

  return (
    <SearchContext.Provider
      value={{
        searchText,
        setSearchText: updateSearch,
        clearSearch,
        highlightedTableIds,
        isTableHighlighted,
        isSearching,
        isFilterMode,
        setIsFilterMode: toggleFilterMode,
        shouldShowTable,
        shouldShowRelationship,
        getRelatedTableIds,
        searchResult,
        getTablePosition,
      }}
    >
      {children}
    </SearchContext.Provider>
  );
}
