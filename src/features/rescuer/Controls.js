import { useCallback, useRef, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Chip } from "../appointments/components/Controls";
import { watchData } from "../sos/services/watchData";
import { styles } from "../../shared/theme/rifqTheme";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import FormInput from "../../shared/components/FormInput";

export function useRecords(ref) {
  const [state,set] = useState(null);
  const [attempt,retry] = useState(0);
  useFocusEffect(useCallback(()=>{
    if (!ref) return;
    const stop = watchData(ref,"rescuer",snap=>{
      const docs = snap.docs || (snap.exists() ? [snap] : []);
      set({ref,attempt,rows:docs.map(d=>({...d.data(),id:d.id}))});
    },()=>set({ref,attempt,error:true}));
    return ()=>{stop(); set(null);};
  },[ref,attempt]));
  const current = ref && state?.ref===ref && state.attempt===attempt ? state : null;
  return {rows:current?.rows || [],loading:!!ref && !current,error:current?.error,
    retry:()=>{set(null);retry(n=>n+1);}};
}

export function Options({values,value,onChange,multiple=false}) {
  return <View style={[styles.rtl,styles.row,{flexWrap:"wrap"}]}>
    {Object.entries(values).map(([key,label])=>{
      const selected = multiple ? value.includes(key) : value===key;
      return <Chip key={key} label={label} selected={selected} onPress={()=>onChange(!multiple ? key :
        selected ? value.filter(k=>k!==key) : [...value,key])} />;
    })}
  </View>;
}

export function useFields(initial) {
  const [data,set] = useState(initial);
  const change = patch=>set(old=>({...old,...patch}));
  const field = (key,label,maxLength,props={})=><FormInput label={label} value={String(data[key]??"")}
    maxLength={maxLength} onChangeText={v=>change({[key]:v})} {...props} />;
  return {data,change,field};
}

export function Submit({label,run,tone,revision}) {
  const lock = useRef(false);
  const [busy,setBusy] = useState(false);
  const [failure,setFailure] = useState(null);
  const error=failure?.revision===revision ? failure?.message : "";
  async function submit() {
    if(lock.current) return;
    lock.current=true;
    setBusy(true);
    setFailure(null);
    try { await run(); }
    catch(e) {
      setFailure({revision,message:/^[\u0600-\u06ff]/.test(e.message) ? e.message : "تعذّر تنفيذ الطلب. تحقق من الاتصال والصلاحيات وتوفر الحالة."});
    } finally { lock.current=false; setBusy(false); }
  }
  return <>
    {!!error && <Copy style={styles.error}>{error}</Copy>}
    <Button label={busy?"جارٍ الحفظ…":label} tone={tone} onPress={submit} disabled={busy} />
  </>;
}
