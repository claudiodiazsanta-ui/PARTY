import com.familia.juegos.Hub;
import java.io.*;
/** El mismo servidor de la app, pero en el ordenador, para las pruebas. Uso: HubMain carpeta-del-repositorio carpeta-canciones puerto */
public class HubMain { public static void main(final String[] a) throws Exception {
  final Hub h = new Hub(new Hub.Source() { public InputStream open(String p) throws IOException { return new FileInputStream(new File(a[0], p)); } }, new File(a[1]));
  System.out.println(h.start(Integer.parseInt(a[2])) + " " + h.port());
  for (;;) Thread.sleep(1000); } }
