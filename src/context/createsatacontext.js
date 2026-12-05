import React, { useMemo, useReducer } from "react";
export default function createScreateDataContextataContext(reducer, actions, initialState) {
  const Context = React.createContext();

  const Provider = ({ children }) => {
    const [state, dispatch] = useReducer(reducer, initialState);

    const boundActions = useMemo(() => {
      const bindings = {};
      for (const key in actions) {
        bindings[key] = actions[key](dispatch);
      }
      return bindings;
    }, [dispatch]);

    return (
      <Context.Provider value={{ state, ...boundActions }}>
        {children}
      </Context.Provider>
    );
  };

  return { Context, Provider };
}
