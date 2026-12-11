import createDataContext from "./createsatacontext";
import { db, auth } from "../config/firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getDocs, query, where } from "firebase/firestore";
import { doc, updateDoc } from "firebase/firestore";
import { deleteDoc } from "firebase/firestore";
const reducer = (state, action) => {
switch (action.type) {
    case "add-pet":
      return {...state, pets: [...state.pets, action.payload] };
      case "get-pets":
  return {
    ...state,
    pets: action.payload
  };
  case "edit-pet":
    return {...state , pets :state.pets.map((pet)=>{
      return  pet.id === action.payload.id ?  {...pet , ...action.payload } :  pet
    }) };
    case "delete-pet":
        return {...state , pets: state.pets.filter((pet)=> pet.id!==action.payload )};
    
      default:
      return state;
  }
}
const addpet = (dispatch) => async (petData)=>{
    try{
        const user = auth.currentUser;
        if(!user){
            throw new Error("User not logged in");
        }

        const docref =await addDoc(collection(db , "pets"), {
            ...petData,
            ownerId :user.uid,
            createdAt : serverTimestamp()
        }) 
        console.log("Pet added successfully", docref.id);    

        dispatch({type: "add-pet" , payload:{
            ...petData ,
            id:docref.id ,
            ownerId: user.uid

        }})
        return true;
    }
    catch (err){
        console.log(err.message);
        return false;
    }}


    const getPets = (dispatch) => async () => {
    try {
        const user = auth.currentUser;
        if (!user) {
            throw new Error("User not logged in");
        }
const q = query(collection(db, "pets") , where("ownerId", "==", user.uid));
      const snapshot = await getDocs(q);

      const pets = snapshot.docs.map((doc) => ({
        ...doc.data(),
        id: doc.id,
      }))
      dispatch({ type: "get-pets", payload: pets });
        
    }
    catch (err) {  
        console.log(err.message);   
    }
    }

const editpet = (dispatch)=>async (petId , petData)=>{
   try{
    const user = auth.currentUser
    if (!user){
        throw new Error("user not logged in")
    }
   await updateDoc(doc(db , "pets",petId ) , {
        ...petData,
    })
dispatch ({type: "edit-pet" , payload:{id:petId , ...petData}})

return true;
}
    catch (err){
        console.log(err.message);   
        return false; 
    }


}
const deletepet = (dispatch)=>async (petId)=>{
    try{
        const user = auth.currentUser
        if (!user){
            throw new Error("user not logged in")
        }
        await deleteDoc(doc(db,"pets",petId))
    dispatch({type: "delete-pet" , payload:petId})
    return true;
    }
    catch (err){
        console.log(err.message);   
        return false; 
    }
}

export const { Context: PetsContext, Provider: PetsProvider } =
  createDataContext(reducer, { addpet, getPets, editpet, deletepet }, { pets: [] });
