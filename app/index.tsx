import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Alert, Button, FlatList, StyleSheet, Text, TextInput, View } from "react-native";

const penaltyRate = 2;

export default function HomeScreen() {
  const [cds, setCds] = useState<any[]>([]);
  const [borrowed, setBorrowed] = useState<any[]>([]);
  const [borrowers, setBorrowers] = useState<{ [key: string]: string }>({});
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalBorrowed, setTotalBorrowed] = useState(0);

  const initialCDs = [
    { id: "1", title: "Thriller", artist: "Michael Jackson", copies: 3 },
    { id: "2", title: "Back in Black", artist: "AC/DC", copies: 2 },
    { id: "3", title: "21", artist: "Adele", copies: 4 }
  ];

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await AsyncStorage.getItem("cdData");
        if (data) {
          const parsed = JSON.parse(data);
          setCds(parsed.cds && parsed.cds.length ? parsed.cds : initialCDs);
          setBorrowed(parsed.borrowed || []);
          setTotalIncome(parsed.totalIncome || 0);
          setTotalBorrowed(parsed.totalBorrowed || 0);
        } else {
          setCds(initialCDs);
        }
      } catch (e) {
        console.log("Error loading data:", e);
        setCds(initialCDs);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const saveData = async () => {
      try {
        const data = { cds, borrowed, totalIncome, totalBorrowed };
        await AsyncStorage.setItem("cdData", JSON.stringify(data));
      } catch (e) {
        console.log("Error saving data:", e);
      }
    };
    saveData();
  }, [cds, borrowed, totalIncome, totalBorrowed]);

  const borrowCD = (cd: any) => {
    const borrowerName = borrowers[cd.id] || "";
    if (cd.copies <= 0) {
      Alert.alert("CD not available");
      return;
    }
    if (!borrowerName) {
      Alert.alert("Enter borrower name");
      return;
    }

    const borrowDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(borrowDate.getDate() + 7);

    const newBorrow = {
      id: Math.random().toString(),
      title: cd.title,
      borrower: borrowerName,
      borrowDate,
      dueDate
    };

    setBorrowed([...borrowed, newBorrow]);
    setCds(cds.map(c => c.id === cd.id ? { ...c, copies: c.copies - 1 } : c));
    setTotalBorrowed(totalBorrowed + 1);

    setBorrowers({ ...borrowers, [cd.id]: "" });
  };

  const calculatePenalty = (item: any) => {
    const today = new Date();
    const due = new Date(item.dueDate);
    if (today <= due) return 0;
    const diff = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
    return diff * penaltyRate;
  };

  const returnCD = (item: any) => {
    const penalty = calculatePenalty(item);
    setTotalIncome(totalIncome + penalty);
    setCds(cds.map(c => c.title === item.title ? { ...c, copies: c.copies + 1 } : c));
    setBorrowed(borrowed.filter(b => b.id !== item.id));
    Alert.alert("Returned", "Penalty PHP " + penalty);
  };

  return (
    <View style={styles.container}>

      <Text style={styles.mainTitle}>Cabal CDs</Text>

      <View style={styles.summaryBox}>
        <Text style={styles.summaryText}>Total Borrowed: {totalBorrowed}</Text>
        <Text style={styles.summaryText}>Total Income: PHP {totalIncome}</Text>
      </View>

      <Text style={styles.sectionTitle}>Available CDs</Text>
      <FlatList
        data={cds}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.availableCard}>
            <Text style={styles.cdTitle}>{item.title}</Text>
            <Text>{item.artist}</Text>
            <Text>Copies Available: {item.copies}</Text>

            <TextInput
              placeholder="Borrower Name"
              value={borrowers[item.id] || ""}
              onChangeText={text => setBorrowers({ ...borrowers, [item.id]: text })}
              style={styles.input}
            />

            <Button title="Borrow CD" onPress={() => borrowCD(item)} />
          </View>
        )}
      />

      <Text style={styles.sectionTitle}>Borrowed CDs</Text>
      <FlatList
        data={borrowed}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.borrowedCard}>
            <Text style={styles.cdTitle}>{item.title}</Text>
            <Text>Borrower: {item.borrower}</Text>
            <Text>Borrow Date: {new Date(item.borrowDate).toDateString()}</Text>
            <Text>Due Date: {new Date(item.dueDate).toDateString()}</Text>
            <Text style={styles.penalty}>Penalty: PHP {calculatePenalty(item)}</Text>

            <Button title="Return CD" onPress={() => returnCD(item)} />
          </View>
        )}
      />

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f5f5f5", padding: 20, marginTop: 40 },
  mainTitle: { fontSize: 28, fontWeight: "bold", textAlign: "center", marginBottom: 15, color: "#2196F3" },
  sectionTitle: { fontSize: 20, fontWeight: "bold", marginVertical: 10 },
  summaryBox: { backgroundColor: "#2196F3", padding: 15, borderRadius: 10, marginBottom: 15 },
  summaryText: { color: "white", fontSize: 16, fontWeight: "bold" },
  availableCard: { backgroundColor: "white", padding: 15, borderRadius: 10, marginBottom: 10, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  borrowedCard: { backgroundColor: "#FFECB3", padding: 15, borderRadius: 10, marginBottom: 10 },
  cdTitle: { fontSize: 16, fontWeight: "bold" },
  penalty: { color: "red", fontWeight: "bold" },
  input: { borderWidth: 1, borderColor: "#ccc", borderRadius: 5, padding: 8, marginVertical: 8 }
});