package id.jekktopup.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

private val Bg = Color(0xFF090B14)
private val Panel = Color(0xFF151A2B)
private val Purple = Color(0xFF8B5CF6)
private val Muted = Color(0xFF9AA3B8)

data class Product(val name: String, val category: String, val description: String, val sku: String = "Belum terhubung")

private val catalog = listOf(
    Product("Mobile Legends", "MOBA", "Diamond dan Weekly Diamond Pass"),
    Product("Free Fire", "Battle Royale", "Diamond"),
    Product("PUBG Mobile", "Battle Royale", "Unknown Cash (UC)"),
    Product("Call of Duty Mobile", "FPS", "CP"),
    Product("Genshin Impact", "RPG", "Genesis Crystal"),
    Product("Honkai: Star Rail", "RPG", "Oneiric Shard"),
    Product("Zenless Zone Zero", "RPG", "Monochrome"),
    Product("Wuthering Waves", "RPG", "Lunite"),
    Product("Honor of Kings", "MOBA", "Tokens"),
    Product("Arena of Valor", "MOBA", "Vouchers"),
    Product("Roblox", "Voucher", "Robux / Gift Card"),
    Product("Clash of Clans", "Strategy", "Gold Pass / Gems"),
    Product("Clash Royale", "Strategy", "Gems / Pass"),
    Product("League of Legends: Wild Rift", "MOBA", "Wild Cores"),
    Product("Brawl Stars", "Action", "Gems"),
    Product("EA SPORTS FC Mobile", "Sports", "FC Points"),
    Product("eFootball", "Sports", "eFootball Coins"),
    Product("Blood Strike", "FPS", "Gold"),
    Product("Arena Breakout", "FPS", "Bonds"),
    Product("Ragnarok Origin", "RPG", "Nyan Berry"),
    Product("Steam Wallet", "PC & Console", "Steam Wallet Code"),
    Product("Valorant Points", "PC & Console", "VP"),
    Product("PlayStation Store", "PC & Console", "PSN Wallet"),
    Product("Google Play", "Voucher", "Google Play Gift Code"),
    Product("Apple Gift Card", "Voucher", "Apple Gift Card"),
    Product("Garena Shells", "Voucher", "Garena Shells")
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { JekkApp() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun JekkApp() {
    var query by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Semua") }
    var selected by remember { mutableStateOf<Product?>(null) }
    var tab by remember { mutableStateOf(0) }
    var playerId by remember { mutableStateOf("") }
    var zoneId by remember { mutableStateOf("") }
    var orders by remember { mutableStateOf(listOf<String>()) }
    val categories = listOf("Semua", "MOBA", "Battle Royale", "RPG", "FPS", "Sports", "PC & Console", "Voucher")
    val filtered = catalog.filter {
        (category == "Semua" || it.category == category) &&
        (it.name.contains(query, true) || it.description.contains(query, true))
    }

    MaterialTheme(colorScheme = darkColorScheme(
        background = Bg, surface = Panel, primary = Purple,
        onBackground = Color.White, onSurface = Color.White
    )) {
        Scaffold(
            containerColor = Bg,
            bottomBar = {
                NavigationBar(containerColor = Panel) {
                    NavigationBarItem(selected = tab == 0, onClick = { tab = 0 }, icon = { Icon(Icons.Default.Home, null) }, label = { Text("Beranda") })
                    NavigationBarItem(selected = tab == 1, onClick = { tab = 1 }, icon = { Icon(Icons.Default.ReceiptLong, null) }, label = { Text("Pesanan") })
                    NavigationBarItem(selected = tab == 2, onClick = { tab = 2 }, icon = { Icon(Icons.Default.Person, null) }, label = { Text("Akun") })
                }
            }
        ) { padding ->
            if (tab == 0) {
                LazyColumn(Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp)) {
                    item {
                        Spacer(Modifier.height(18.dp))
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("JEKK TOPUP", color = Purple, fontSize = 25.sp, fontWeight = FontWeight.Black)
                                Text("Top up cepat, main tanpa batas", color = Muted, fontSize = 12.sp)
                            }
                            Surface(color = Panel, shape = RoundedCornerShape(14.dp)) {
                                Icon(Icons.Default.Bolt, null, tint = Color(0xFFFFD166), modifier = Modifier.padding(12.dp))
                            }
                        }
                        Spacer(Modifier.height(18.dp))
                        Surface(color = Color(0xFF24194A), shape = RoundedCornerShape(18.dp), modifier = Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(18.dp)) {
                                Text("PROMO & GAME FAVORIT", color = Color(0xFFC4B5FD), fontSize = 11.sp, fontWeight = FontWeight.Bold)
                                Spacer(Modifier.height(6.dp))
                                Text("Semua kebutuhan gaming\nada di satu tempat.", fontSize = 22.sp, fontWeight = FontWeight.Bold)
                                Text("Katalog akan mengikuti SKU aktif supplier.", color = Muted, fontSize = 11.sp)
                            }
                        }
                        Spacer(Modifier.height(18.dp))
                        OutlinedTextField(
                            value = query, onValueChange = { query = it },
                            modifier = Modifier.fillMaxWidth(),
                            placeholder = { Text("Cari game atau voucher...") },
                            leadingIcon = { Icon(Icons.Default.Search, null) },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = Purple, unfocusedBorderColor = Panel,
                                focusedTextColor = Color.White, unfocusedTextColor = Color.White
                            )
                        )
                        Spacer(Modifier.height(14.dp))
                        Text("KATEGORI", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            categories.take(4).forEach { c ->
                                FilterChip(selected = category == c, onClick = { category = c }, label = { Text(c, fontSize = 11.sp) })
                            }
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            categories.drop(4).forEach { c ->
                                FilterChip(selected = category == c, onClick = { category = c }, label = { Text(c, fontSize = 11.sp) })
                            }
                        }
                        Spacer(Modifier.height(14.dp))
                        Text("KATALOG PRODUK", fontWeight = FontWeight.Bold, fontSize = 15.sp)
                        Text("${filtered.size} produk contoh • SKU dan harga belum disinkronkan", color = Muted, fontSize = 10.sp)
                        Spacer(Modifier.height(8.dp))
                    }
                    items(filtered) { product ->
                        Surface(
                            color = Panel, shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth().padding(vertical = 5.dp).clickable { selected = product }
                        ) {
                            Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                                Surface(color = Color(0xFF292044), shape = RoundedCornerShape(12.dp)) {
                                    Icon(Icons.Default.SportsEsports, null, tint = Purple, modifier = Modifier.padding(13.dp))
                                }
                                Column(Modifier.weight(1f).padding(start = 12.dp)) {
                                    Text(product.name, fontWeight = FontWeight.SemiBold)
                                    Text("${product.category} • ${product.description}", color = Muted, fontSize = 11.sp)
                                }
                                Icon(Icons.Default.ChevronRight, null, tint = Muted)
                            }
                        }
                    }
                    item { Spacer(Modifier.height(12.dp)); Text("Harga final muncul setelah koneksi supplier aktif.", color = Muted, fontSize = 10.sp) }
                }
            } else if (tab == 1) {
                Column(Modifier.fillMaxSize().padding(padding).padding(18.dp)) {
                    Text("Riwayat Pesanan", fontSize = 23.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(12.dp))
                    if (orders.isEmpty()) Text("Belum ada pesanan.", color = Muted)
                    orders.forEach { Text(it, modifier = Modifier.fillMaxWidth().padding(10.dp), color = Color.White) }
                }
            } else {
                Column(Modifier.fillMaxSize().padding(padding).padding(18.dp)) {
                    Text("Akun JEKK TOPUP", fontSize = 23.sp, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(8.dp))
                    Text("Versi awal • Login, saldo, reseller, dan profil akan ditambahkan setelah backend siap.", color = Muted)
                }
            }
        }

        selected?.let { p ->
            AlertDialog(
                onDismissRequest = { selected = null },
                title = { Text(p.name) },
                text = {
                    Column {
                        Text(p.description, color = Muted)
                        Spacer(Modifier.height(10.dp))
                        OutlinedTextField(value = playerId, onValueChange = { playerId = it }, label = { Text("User ID / Nomor tujuan") }, singleLine = true)
                        if (p.name == "Mobile Legends") {
                            Spacer(Modifier.height(8.dp))
                            OutlinedTextField(value = zoneId, onValueChange = { zoneId = it }, label = { Text("Zone ID") }, singleLine = true)
                        }
                        Spacer(Modifier.height(8.dp))
                        Text("Harga dan pilihan nominal akan dimuat dari Digiflazz setelah backend dikonfigurasi.", fontSize = 11.sp, color = Muted)
                    }
                },
                confirmButton = {
                    TextButton(onClick = {
                        if (playerId.isNotBlank()) {
                            orders = listOf("${p.name} • tujuan $playerId • Menunggu integrasi pembayaran") + orders
                            playerId = ""; zoneId = ""; selected = null; tab = 1
                        }
                    }) { Text("Simpan pesanan", color = Purple) }
                },
                dismissButton = { TextButton(onClick = { selected = null }) { Text("Batal") } }
            )
        }
    }
}
