import createDataContext from "./createDataContext";
import { auth, db } from "../config/firebase";
import { collection, addDoc, serverTimestamp , query , getDocs , where, doc , updateDoc} from "firebase/firestore";

const reducer = (state, action) => {
switch (action.type) {
    case "add-sos" : {
        return {...state , reports:[...state.reports , action.payload]}
    }
    case "get-reports" : {
        return{ ...state , reports:action.payload}
    }
    case "edit-report" : {
        return {...state , reports: state.reports.map((report) =>{
            return report.id===action.payload.id ? {...report , ...action.payload} : report 
        }).filter((report) =>
                report.status === "active" ||
                report.status === "in_progress"
            )
    };};
    default:
        return state;
}}


const addreport = (dispatch) => async (sosdata)=>{

const user = auth.currentUser; 


   try {
    if(!user){
    throw new Error("User not logged in");}

    const docref = await addDoc(collection(db , "sos") , {
        ...sosdata,
        status: "active",
        createdAt : serverTimestamp(),
        ownerId : user.uid
    })
    dispatch({type: "add-sos" , payload:{
        ...sosdata,
        id: docref.id,
        ownerId: user.uid,
        status: "active",
    }})
    return true;}
    catch (err){
        console.log(err.message);
        return false;
    }
}

const getreports = (dispatch) => async ()=>{
  try{  const q = query(collection(db, "sos") , where("status", "in", ["active", "in_progress"]));
const snapshot = await getDocs(q);
const reports = snapshot.docs.map( (doc) => ({
    ...doc.data(),
    id: doc.id
}))

dispatch({type: "get-reports" , payload: reports})
return true;
}
catch (err){
    console.log(err.message);
    return false;
}}

const editreport = (dispatch) => async (reportId , reportData)=>{

try{
    const user = auth.currentUser;
    if(!user){
        throw new Error("User not logged in");
    }
await updateDoc(doc(db , "sos" , reportId) , {
    ...reportData,
})
dispatch({type: "edit-report" , payload:{
    ...reportData,
    id: reportId,
    
}})
return true;
}
catch (err){
    console.log(err.message);
    return false;
}

}

const { Context, Provider } = createDataContext(
    reducer,
    { addreport, getreports, editreport },
    { reports: [] }
);

export {
    Context as SOSContext,
    Provider as SOSProvider
};