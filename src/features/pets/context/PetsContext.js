import { petPayload } from "../utils/petPayload";
import createDataContext from "../../../shared/context/createDataContext";
import { db, auth } from "../../../config/firebase";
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
const addpet = dispatch => async petData => {
  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not logged in");
    const data = { ...petPayload(petData), ownerId: user.uid };
    const ref = await addDoc(collection(db, "pets"), { ...data, createdAt: serverTimestamp() });
    dispatch({ type: "add-pet", payload: { ...data, id: ref.id } });
    return true;
  } catch (error) {
    console.error("Pet create failed", { code: error?.code, message: error?.message });
    return false;
  }
};

const getPets = dispatch => async () => {
  const user = auth.currentUser;
  if (!user) return false;

  try {
    const myPets = query(collection(db, "pets"), where("ownerId", "==", user.uid));
    const snapshot = await getDocs(myPets);
    const pets = snapshot.docs.map(item => ({ ...item.data(), id: item.id }));
    dispatch({ type: "get-pets", payload: pets });
    return true;
  } catch {
    return false;
  }
};

const editpet = dispatch => async (petId, petData) => {
  try {
    if (!auth.currentUser) throw new Error("User not logged in");
    const data = petPayload(petData, true);
    await updateDoc(doc(db, "pets", petId), data);
    dispatch({ type: "edit-pet", payload: { ...data, id: petId } });
    return true;
  } catch (error) {
    console.error("Pet update failed", { petId, code: error?.code, message: error?.message });
    return false;
  }
};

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
